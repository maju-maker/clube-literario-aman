import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

function getClientes(token: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!serviceKey) {
    throw new Error('Variável SUPABASE_SERVICE_ROLE_KEY não encontrada no Vercel.');
  }

  // Cliente autenticado com o token da própria administradora
  const supabaseUser = createClient(url, anonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // Cliente administrativo para criar usuários no Auth
  const supabaseAdmin = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  return { supabaseUser, supabaseAdmin };
}

async function verificarAdmin(req: Request) {
  const authHeader = req.headers.get('authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return { erro: 'Token de autenticação ausente.', status: 401 };
  }

  const token = authHeader.replace('Bearer ', '').trim();
  const { supabaseUser, supabaseAdmin } = getClientes(token);

  const {
    data: { user },
    error: userError,
  } = await supabaseUser.auth.getUser(token);

  if (userError || !user) {
    return { erro: 'Sessão expirada. Saia e entre novamente no site.', status: 401 };
  }

  const { data: perfil, error: perfilError } = await supabaseUser
    .from('perfis')
    .select('is_admin')
    .eq('id', user.id)
    .single();

  if (perfilError || !perfil?.is_admin) {
    return {
      erro: `Permissão negada (${perfilError?.message || 'is_admin = false'}).`,
      status: 403,
    };
  }

  return { supabaseUser, supabaseAdmin, user };
}

export async function GET(req: Request) {
  try {
    const auth = await verificarAdmin(req);
    if ('erro' in auth) {
      return NextResponse.json({ error: auth.erro }, { status: auth.status });
    }

    const [membrosRes, solRes] = await Promise.all([
      auth.supabaseAdmin.from('perfis').select('*').order('nome_guerra'),
      auth.supabaseAdmin
        .from('solicitacoes_acesso')
        .select('*')
        .eq('status', 'pendente')
        .order('criado_em', { ascending: false }),
    ]);

    return NextResponse.json({
      membros: membrosRes.data || [],
      solicitacoes: solRes.data || [],
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || 'Erro interno no servidor.' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const auth = await verificarAdmin(req);
    if ('erro' in auth) {
      return NextResponse.json({ error: auth.erro }, { status: auth.status });
    }

    const body = await req.json();
    const { supabaseAdmin } = auth;

    // Caso 1: Aprovar ou recusar solicitação de cadastro
    if (body.acao === 'processar_solicitacao') {
      const { solicitacao_id, decisao } = body;

      if (decisao === 'recusar') {
        await supabaseAdmin
          .from('solicitacoes_acesso')
          .update({ status: 'recusado' })
          .eq('id', solicitacao_id);

        return NextResponse.json({ ok: true });
      }

      const { data: sol, error: solError } = await supabaseAdmin
        .from('solicitacoes_acesso')
        .select('*')
        .eq('id', solicitacao_id)
        .single();

      if (solError || !sol) {
        return NextResponse.json(
          { error: 'Solicitação não encontrada: ' + (solError?.message || '') },
          { status: 404 }
        );
      }

      const { data: novoUser, error: createError } =
        await supabaseAdmin.auth.admin.createUser({
          email: sol.email,
          password: sol.senha_escolhida,
          email_confirm: true,
        });

      if (createError || !novoUser.user) {
        return NextResponse.json(
          {
            error:
              createError?.message ||
              'Erro ao criar usuário (verifique se SUPABASE_SERVICE_ROLE_KEY usa a chave service_role).',
          },
          { status: 400 }
        );
      }

      const { error: perfilError } = await supabaseAdmin.from('perfis').upsert({
        id: novoUser.user.id,
        nome_guerra: sol.nome_guerra,
        turma_subunidade: sol.turma_subunidade,
        is_admin: false,
      });

      if (perfilError) {
        return NextResponse.json(
          { error: 'Usuário criado, mas erro ao salvar perfil: ' + perfilError.message },
          { status: 400 }
        );
      }

      await supabaseAdmin
        .from('solicitacoes_acesso')
        .update({ status: 'aprovado' })
        .eq('id', solicitacao_id);

      return NextResponse.json({ ok: true });
    }

    // Caso 2: Cadastro manual feito pela administradora
    const { email, password, nome_guerra, turma_subunidade, is_admin } = body;

    const { data: novoUser, error: createError } =
      await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
      });

    if (createError || !novoUser.user) {
      return NextResponse.json(
        { error: createError?.message || 'Erro ao criar usuário.' },
        { status: 400 }
      );
    }

    const { error: perfilError } = await supabaseAdmin.from('perfis').upsert({
      id: novoUser.user.id,
      nome_guerra,
      turma_subunidade,
      is_admin: Boolean(is_admin),
    });

    if (perfilError) {
      return NextResponse.json({ error: perfilError.message }, { status: 400 });
    }

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || 'Erro interno no servidor.' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const auth = await verificarAdmin(req);
    if ('erro' in auth) {
      return NextResponse.json({ error: auth.erro }, { status: auth.status });
    }

    const { id, is_admin } = await req.json();
    const { error } = await auth.supabaseAdmin
      .from('perfis')
      .update({ is_admin })
      .eq('id', id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || 'Erro interno no servidor.' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const auth = await verificarAdmin(req);
    if ('erro' in auth) {
      return NextResponse.json({ error: auth.erro }, { status: auth.status });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'ID não informado.' }, { status: 400 });
    }

    await auth.supabaseAdmin.from('perfis').delete().eq('id', id);
    const { error } = await auth.supabaseAdmin.auth.admin.deleteUser(id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || 'Erro interno no servidor.' },
      { status: 500 }
    );
  }
}
