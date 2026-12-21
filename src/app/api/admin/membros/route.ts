import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

async function validarAdmin(request: Request) {
  const authHeader = request.headers.get('Authorization');
  if (!authHeader) return null;

  const token = authHeader.replace('Bearer ', '');
  const supabaseUser = createClient(supabaseUrl, supabaseAnonKey);
  const {
    data: { user },
    error,
  } = await supabaseUser.auth.getUser(token);

  if (error || !user) return null;

  const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);
  const { data: perfil } = await supabaseAdmin
    .from('perfis')
    .select('is_admin')
    .eq('id', user.id)
    .single();

  if (!perfil?.is_admin) return null;
  return { user, supabaseAdmin };
}

// LISTAR TODOS OS MEMBROS
export async function GET(request: Request) {
  try {
    if (!supabaseServiceKey) {
      return NextResponse.json(
        { error: 'Variável SUPABASE_SERVICE_ROLE_KEY não configurada na Vercel.' },
        { status: 500 }
      );
    }

    const adminCtx = await validarAdmin(request);
    if (!adminCtx) {
      return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 });
    }

    const { data: perfis, error } = await adminCtx.supabaseAdmin
      .from('perfis')
      .select('*')
      .order('nome_guerra', { ascending: true });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ membros: perfis });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Erro interno' }, { status: 500 });
  }
}

// CADASTRAR NOVO CADETE
export async function POST(request: Request) {
  try {
    if (!supabaseServiceKey) {
      return NextResponse.json(
        { error: 'Variável SUPABASE_SERVICE_ROLE_KEY não configurada na Vercel.' },
        { status: 500 }
      );
    }

    const adminCtx = await validarAdmin(request);
    if (!adminCtx) {
      return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 });
    }

    const body = await request.json();
    const { email, password, nome_guerra, turma_subunidade, is_admin } = body;

    if (!email || !password || !nome_guerra || !turma_subunidade) {
      return NextResponse.json(
        { error: 'Preencha e-mail, senha, nome de guerra e turma/subunidade.' },
        { status: 400 }
      );
    }

    // 1. Cria o usuário no Supabase Auth já com e-mail confirmado
    const { data: authData, error: authError } =
      await adminCtx.supabaseAdmin.auth.admin.createUser({
        email: email.trim(),
        password,
        email_confirm: true,
      });

    if (authError || !authData.user) {
      return NextResponse.json(
        { error: authError?.message || 'Erro ao criar login do cadete.' },
        { status: 400 }
      );
    }

    // 2. Insere ou atualiza os dados na tabela perfis
    const { error: perfilError } = await adminCtx.supabaseAdmin.from('perfis').upsert({
      id: authData.user.id,
      nome_guerra: nome_guerra.trim(),
      turma_subunidade: turma_subunidade.trim(),
      is_admin: Boolean(is_admin),
    });

    if (perfilError) {
      return NextResponse.json({ error: perfilError.message }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Erro interno' }, { status: 500 });
  }
}

// ALTERAR PERMISSÃO ADMIN OU EXCLUIR MEMBRO
export async function PATCH(request: Request) {
  try {
    const adminCtx = await validarAdmin(request);
    if (!adminCtx) {
      return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 });
    }

    const { id, is_admin } = await request.json();
    const { error } = await adminCtx.supabaseAdmin
      .from('perfis')
      .update({ is_admin: Boolean(is_admin) })
      .eq('id', id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Erro interno' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const adminCtx = await validarAdmin(request);
    if (!adminCtx) {
      return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'ID não informado.' }, { status: 400 });
    }

    if (id === adminCtx.user.id) {
      return NextResponse.json(
        { error: 'Você não pode excluir a sua própria conta de administradora.' },
        { status: 400 }
      );
    }

    await adminCtx.supabaseAdmin.from('perfis').delete().eq('id', id);
    const { error } = await adminCtx.supabaseAdmin.auth.admin.deleteUser(id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Erro interno' }, { status: 500 });
  }
}
