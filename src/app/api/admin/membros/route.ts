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

// LISTAR MEMBROS + SOLICITAÇÕES PENDENTES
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

    const [perfisRes, solRes] = await Promise.all([
      adminCtx.supabaseAdmin
        .from('perfis')
        .select('*')
        .order('nome_guerra', { ascending: true }),
      adminCtx.supabaseAdmin
        .from('solicitacoes_acesso')
        .select('*')
        .eq('status', 'pendente')
        .order('criado_em', { ascending: true }),
    ]);

    if (perfisRes.error) {
      return NextResponse.json({ error: perfisRes.error.message }, { status: 400 });
    }

    return NextResponse.json({
      membros: perfisRes.data || [],
      solicitacoes: solRes.data || [],
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Erro interno' }, { status: 500 });
  }
}

// CADASTRAR CADETE MANUALMENTE OU APROVAR SOLICITAÇÃO (INSCRIÇÃO / RENOVAÇÃO)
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

    // FLUXO 1: APROVAR OU RECUSAR SOLICITAÇÃO DA TELA INICIAL
    if (body.acao === 'processar_solicitacao') {
      const { solicitacao_id, decisao } = body;

      const { data: sol, error: solErr } = await adminCtx.supabaseAdmin
        .from('solicitacoes_acesso')
        .select('*')
        .eq('id', solicitacao_id)
        .single();

      if (solErr || !sol) {
        return NextResponse.json({ error: 'Solicitação não encontrada.' }, { status: 404 });
      }

      if (decisao === 'recusar') {
        await adminCtx.supabaseAdmin
          .from('solicitacoes_acesso')
          .update({ status: 'recusado', senha_escolhida: null })
          .eq('id', solicitacao_id);
        return NextResponse.json({ success: true });
      }

      // Se for NOVO MEMBRO: cria usuário no Auth + perfil
      if (sol.tipo === 'novo') {
        const { data: authData, error: authError } =
          await adminCtx.supabaseAdmin.auth.admin.createUser({
            email: sol.email.trim(),
            password: sol.senha_escolhida || 'Aman@2026',
            email_confirm: true,
          });

        if (authError || !authData.user) {
          return NextResponse.json(
            { error: authError?.message || 'Erro ao criar conta do novo membro.' },
            { status: 400 }
          );
        }

        await adminCtx.supabaseAdmin.from('perfis').upsert({
          id: authData.user.id,
          nome_guerra: sol.nome_guerra.trim(),
          turma_subunidade: sol.turma_subunidade.trim(),
          is_admin: false,
        });
      } else if (sol.tipo === 'renovacao') {
        // Se for RENOVAÇÃO: localiza o usuário pelo e-mail e atualiza turma/nome de guerra
        const { data: usersList } = await adminCtx.supabaseAdmin.auth.admin.listUsers();
        const usuarioExistente = usersList?.users?.find(
          (u) => u.email?.toLowerCase() === sol.email.trim().toLowerCase()
        );

        if (!usuarioExistente) {
          return NextResponse.json(
            {
              error:
                'E-mail não encontrado nos cadastros antigos. Aprove como Novo Membro ou verifique o e-mail.',
            },
            { status: 400 }
          );
        }

        await adminCtx.supabaseAdmin.from('perfis').upsert({
          id: usuarioExistente.id,
          nome_guerra: sol.nome_guerra.trim(),
          turma_subunidade: sol.turma_subunidade.trim(),
        });
      }

      // Marca solicitação como aprovada e limpa a senha temporária do banco
      await adminCtx.supabaseAdmin
        .from('solicitacoes_acesso')
        .update({ status: 'aprovado', senha_escolhida: null })
        .eq('id', solicitacao_id);

      return NextResponse.json({ success: true });
    }

    // FLUXO 2: CADASTRO MANUAL DIRETO PELO ADMIN
    const { email, password, nome_guerra, turma_subunidade, is_admin } = body;

    if (!email || !password || !nome_guerra || !turma_subunidade) {
      return NextResponse.json(
        { error: 'Preencha e-mail, senha, nome de guerra e turma/subunidade.' },
        { status: 400 }
      );
    }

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
