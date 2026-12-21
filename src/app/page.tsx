'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import {
  BookOpen,
  LogOut,
  Search,
  Star,
  Plus,
  CheckCircle2,
  Clock,
  MessageSquare,
  UserCheck,
  X,
  AlertTriangle,
  ImagePlus,
  RefreshCw,
  Users,
  Shield,
  Trash2,
  Pencil,
  UserPlus,
  Check,
} from 'lucide-react';

// Lista estruturada de Turmas / Subunidades da AMAN
const TURMAS_AMAN = [
  {
    grupo: '1º Ano — Curso Básico',
    opcoes: [
      '1º Ano - B1',
      '1º Ano - B2',
      '1º Ano - B3',
      '1º Ano - B4',
      '1º Ano - B5',
      '1º Ano - B6',
      '1º Ano - B7',
      '1º Ano - B8',
      '1º Ano - B9',
      '1º Ano - B10',
      '1º Ano - B11',
      '1º Ano - B12',
    ],
  },
  {
    grupo: '2º Ano — Cursos',
    opcoes: [
      '2º Ano Inf - I1',
      '2º Ano Inf - I2',
      '2º Ano Inf - I3',
      '2º Ano Inf - I4',
      '2º Ano Cav - C1',
      '2º Ano Cav - C2',
      '2º Ano Eng - E1',
      '2º Ano Eng - E2',
      '2º Ano Art - A1',
      '2º Ano Art - A2',
      '2º Ano Com - CM1',
      '2º Ano Mat Bel - MB1',
      '2º Ano Int - S1',
      '2º Ano Int - S2',
    ],
  },
  {
    grupo: '3º Ano — Cursos',
    opcoes: [
      '3º Ano Inf - I5',
      '3º Ano Inf - I6',
      '3º Ano Inf - I7',
      '3º Ano Inf - I8',
      '3º Ano Cav - C3',
      '3º Ano Cav - C4',
      '3º Ano Eng - E3',
      '3º Ano Eng - E4',
      '3º Ano Art - A3',
      '3º Ano Art - A4',
      '3º Ano Com - CM2',
      '3º Ano Mat Bel - MB2',
      '3º Ano Int - S3',
      '3º Ano Int - S4',
    ],
  },
  {
    grupo: '4º Ano — Cursos',
    opcoes: [
      '4º Ano Inf - I9',
      '4º Ano Inf - I10',
      '4º Ano Inf - I11',
      '4º Ano Inf - I12',
      '4º Ano Cav - C5',
      '4º Ano Cav - C6',
      '4º Ano Eng - E5',
      '4º Ano Eng - E6',
      '4º Ano Art - A5',
      '4º Ano Art - A6',
      '4º Ano Com - CM3',
      '4º Ano Mat Bel - MB3',
      '4º Ano Int - S5',
      '4º Ano Int - S6',
    ],
  },
  {
    grupo: 'Outros Integrantes',
    opcoes: ['Oficial / Instrutor', 'Corpo Permanente / Civil'],
  },
];

interface Perfil {
  id: string;
  nome_guerra: string;
  turma_subunidade: string;
  is_admin: boolean;
}

interface SolicitacaoAcesso {
  id: string;
  tipo: 'novo' | 'renovacao';
  nome_guerra: string;
  turma_subunidade: string;
  email: string;
  telefone: string | null;
  status: 'pendente' | 'aprovado' | 'recusado';
  criado_em: string;
}

interface Livro {
  id: string;
  titulo: string;
  autor: string;
  editora: string;
  categoria: string;
  capa_url: string | null;
  exemplares_total: number;
  exemplares_disponiveis: number;
}

interface Emprestimo {
  id: string;
  livro_id: string;
  usuario_id: string;
  data_emprestimo: string;
  data_prevista: string;
  observacoes_estado: string | null;
  observacoes_devolucao?: string | null;
  status: 'ativo' | 'devolvido';
  renovacoes_realizadas?: number;
  limite_renovacoes?: number;
  livros?: { titulo: string; autor: string; editora: string };
  perfis?: { nome_guerra: string; turma_subunidade: string };
}

interface Comentario {
  id: string;
  livro_id: string;
  usuario_id: string;
  nota: number;
  texto: string;
  criado_em: string;
  perfis?: { nome_guerra: string; turma_subunidade: string };
}

export default function BibliotecaApp() {
  const [session, setSession] = useState<any>(null);
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [loading, setLoading] = useState(true);

  // Estados de Login + Cadastro de Novo Membro
  const [modoAcesso, setModoAcesso] = useState<'login' | 'cadastro'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [solNomeGuerra, setSolNomeGuerra] = useState('');
  const [solTurmaSubunidade, setSolTurmaSubunidade] = useState('');
  const [solEmail, setSolEmail] = useState('');
  const [solTelefone, setSolTelefone] = useState('');
  const [solSenha, setSolSenha] = useState('');
  const [enviandoSolicitacao, setEnviandoSolicitacao] = useState(false);

  // Estados do Acervo e Navegação
  const [aba, setAba] = useState<'catalogo' | 'meus' | 'ativos'>('catalogo');
  const [livros, setLivros] = useState<Livro[]>([]);
  const [emprestimos, setEmprestimos] = useState<Emprestimo[]>([]);
  const [busca, setBusca] = useState('');
  const [renovandoId, setRenovandoId] = useState<string | null>(null);

  // Modal de Confirmação de Empréstimo + Vistoria de Retirada
  const [livroEmprestimo, setLivroEmprestimo] = useState<Livro | null>(null);
  const [defeitosObservados, setDefeitosObservados] = useState('');
  const [salvandoEmprestimo, setSalvandoEmprestimo] = useState(false);

  // Modal de Confirmação de Devolução + Vistoria de Retorno
  const [emprestimoDevolvendo, setEmprestimoDevolvendo] = useState<Emprestimo | null>(null);
  const [obsDevolucao, setObsDevolucao] = useState('');
  const [salvandoDevolucao, setSalvandoDevolucao] = useState(false);

  // Modal de Comentários
  const [livroSelecionado, setLivroSelecionado] = useState<Livro | null>(null);
  const [comentarios, setComentarios] = useState<Comentario[]>([]);
  const [novaNota, setNovaNota] = useState(5);
  const [novoTexto, setNovoTexto] = useState('');

  // Modal Novo Livro (Admin)
  const [modalNovoLivro, setModalNovoLivro] = useState(false);
  const [titulo, setTitulo] = useState('');
  const [autor, setAutor] = useState('');
  const [editora, setEditora] = useState('');
  const [categoria, setCategoria] = useState('Estratégia e História');
  const [qtd, setQtd] = useState(1);
  const [arquivoCapa, setArquivoCapa] = useState<File | null>(null);
  const [enviandoLivro, setEnviandoLivro] = useState(false);

  // Modal Editar Livro (Admin)
  const [livroEditando, setLivroEditando] = useState<Livro | null>(null);
  const [editTitulo, setEditTitulo] = useState('');
  const [editAutor, setEditAutor] = useState('');
  const [editEditora, setEditEditora] = useState('');
  const [editCategoria, setEditCategoria] = useState('');
  const [editQtdTotal, setEditQtdTotal] = useState(1);
  const [editArquivoCapa, setEditArquivoCapa] = useState<File | null>(null);
  const [salvandoEdicao, setSalvandoEdicao] = useState(false);

  // Modal Gestão de Membros e Solicitações (Admin)
  const [modalMembros, setModalMembros] = useState(false);
  const [abaModalMembros, setAbaModalMembros] = useState<'solicitacoes' | 'membros'>('solicitacoes');
  const [membros, setMembros] = useState<Perfil[]>([]);
  const [solicitacoes, setSolicitacoes] = useState<SolicitacaoAcesso[]>([]);
  const [carregandoMembros, setCarregandoMembros] = useState(false);
  const [processandoSolId, setProcessandoSolId] = useState<string | null>(null);
  const [novoEmailCadete, setNovoEmailCadete] = useState('');
  const [novaSenhaCadete, setNovaSenhaCadete] = useState('');
  const [novoNomeGuerra, setNovoNomeGuerra] = useState('');
  const [novaTurmaSubunidade, setNovaTurmaSubunidade] = useState('');
  const [novoIsAdmin, setNovoIsAdmin] = useState(false);
  const [salvandoCadete, setSalvandoCadete] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) carregarDados(session.user.id);
      else setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) carregarDados(session.user.id);
      else {
        setPerfil(null);
        setLoading(false);
      }
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  async function carregarDados(userId: string) {
    setLoading(true);
    const [perfilRes, livrosRes, empRes] = await Promise.all([
      supabase.from('perfis').select('*').eq('id', userId).single(),
      supabase.from('livros').select('*').order('titulo'),
      supabase
        .from('emprestimos')
        .select('*, livros(titulo, autor, editora), perfis(nome_guerra, turma_subunidade)')
        .eq('status', 'ativo')
        .order('data_prevista', { ascending: true }),
    ]);

    if (perfilRes.data) setPerfil(perfilRes.data);
    if (livrosRes.data) setLivros(livrosRes.data);
    if (empRes.data) setEmprestimos(empRes.data as Emprestimo[]);
    setLoading(false);
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthError('');
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setAuthError('Credenciais inválidas. Verifique seu e-mail e senha.');
  }

  async function handleEnviarCadastro(e: React.FormEvent) {
    e.preventDefault();
    if (!solTurmaSubunidade) {
      alert('Por favor, selecione sua Turma / Subunidade.');
      return;
    }
    if (!solTelefone.trim()) {
      alert('Por favor, informe seu número de WhatsApp.');
      return;
    }

    setEnviandoSolicitacao(true);

    const { error } = await supabase.from('solicitacoes_acesso').insert({
      tipo: 'novo',
      nome_guerra: solNomeGuerra.trim(),
      turma_subunidade: solTurmaSubunidade,
      email: solEmail.trim(),
      telefone: solTelefone.trim(),
      senha_escolhida: solSenha,
    });

    setEnviandoSolicitacao(false);

    if (error) {
      alert('Erro ao enviar cadastro: ' + error.message);
    } else {
      alert(
        'Cadastro enviado com sucesso! Assim que a Coordenação do Clube Literário aprovar, você poderá entrar com o e-mail e a senha escolhidos e será adicionado ao grupo do WhatsApp.'
      );
      setSolNomeGuerra('');
      setSolTurmaSubunidade('');
      setSolEmail('');
      setSolTelefone('');
      setSolSenha('');
      setModoAcesso('login');
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut();
  }

  function abrirModalEmprestimo(livro: Livro) {
    setLivroEmprestimo(livro);
    setDefeitosObservados('');
  }

  async function confirmarEmprestimo(e: React.FormEvent) {
    e.preventDefault();
    if (!session || !livroEmprestimo) return;

    setSalvandoEmprestimo(true);
    const prevista = new Date();
    prevista.setDate(prevista.getDate() + 30);
    const dataPrevistaStr = prevista.toISOString().split('T')[0];

    const { error } = await supabase.from('emprestimos').insert({
      livro_id: livroEmprestimo.id,
      usuario_id: session.user.id,
      data_prevista: dataPrevistaStr,
      observacoes_estado: defeitosObservados.trim() || 'Nenhuma avaria observada na retirada.',
    });

    setSalvandoEmprestimo(false);

    if (error) {
      alert('Não foi possível registrar o empréstimo: ' + error.message);
    } else {
      alert(
        `Empréstimo registrado com sucesso!\nPrazo de devolução: 30 dias (${new Date(
          dataPrevistaStr + 'T12:00:00'
        ).toLocaleDateString('pt-BR')}).`
      );
      setLivroEmprestimo(null);
      setDefeitosObservados('');
      carregarDados(session.user.id);
    }
  }

  async function renovarEmprestimo(emprestimoId: string) {
    if (!session) return;
    setRenovandoId(emprestimoId);

    const { data, error } = await supabase.rpc('renovar_emprestimo', {
      p_emprestimo_id: emprestimoId,
      p_dias_adicionais: 30,
    });

    setRenovandoId(null);

    if (error) {
      alert('Não foi possível renovar: ' + error.message);
    } else {
      const novaDataFormatada = data?.data_prevista
        ? new Date(data.data_prevista + 'T12:00:00').toLocaleDateString('pt-BR')
        : '+30 dias';
      alert(`Empréstimo renovado com sucesso!\nNovo prazo de devolução: ${novaDataFormatada}.`); carregarDados(session.user.id); } }  function abrirModalDevolucao(emp: Emprestimo) { setEmprestimoDevolvendo(emp); setObsDevolucao(''); }  async function confirmarDevolucao(e: React.FormEvent) { e.preventDefault(); if (!session \vert{}\vert{} !emprestimoDevolvendo) return;  setSalvandoDevolucao(true); const { error } = await supabase .from('emprestimos') .update({ status: 'devolvido', data_devolucao: new Date().toISOString(), observacoes_devolucao: obsDevolucao.trim() \vert{}\vert{} 'Devolvido sem novas avarias.', }) .eq('id', emprestimoDevolvendo.id);  setSalvandoDevolucao(false);  if (error) { alert('Erro ao devolver: ' + error.message); } else { alert('Devolução e vistoria confirmadas! O exemplar já está disponível no catálogo.'); setEmprestimoDevolvendo(null); setObsDevolucao(''); carregarDados(session.user.id); } }  async function abrirComentarios(livro: Livro) { setLivroSelecionado(livro); const { data } = await supabase .from('comentarios') .select('*, perfis(nome_guerra, turma_subunidade)') .eq('livro_id', livro.id) .order('criado_em', { ascending: false });  setComentarios((data as Comentario[]) \vert{}\vert{} []); }  async function enviarComentario(e: React.FormEvent) { e.preventDefault(); if (!session \vert{}\vert{} !livroSelecionado \vert{}\vert{} !novoTexto.trim()) return;  const { error } = await supabase.from('comentarios').insert({ livro_id: livroSelecionado.id, usuario_id: session.user.id, nota: novaNota, texto: novoTexto.trim(), });  if (error) { alert('Erro ao publicar comentário: ' + error.message); } else { setNovoTexto(''); setNovaNota(5); abrirComentarios(livroSelecionado); } }  async function cadastrarLivro(e: React.FormEvent) { e.preventDefault(); if (!session) return; setEnviandoLivro(true);  let capaUrlFinal: string \vert{} null = null;  if (arquivoCapa) { const extensao = arquivoCapa.name.split('.').pop(); const nomeArquivo = `${Date.now()}-${Math.random().toString(36).substring(2)}.${extensao}`;

      const { error: uploadError } = await supabase.storage
        .from('capas')
        .upload(nomeArquivo, arquivoCapa);

      if (uploadError) {
        alert('Erro ao enviar imagem da capa: ' + uploadError.message);
        setEnviandoLivro(false);
        return;
      }

      const { data: urlData } = supabase.storage.from('capas').getPublicUrl(nomeArquivo);
      capaUrlFinal = urlData.publicUrl;
    }

    const { error } = await supabase.from('livros').insert({
      titulo: titulo.trim(),
      autor: autor.trim(),
      editora: editora.trim(),
      categoria: categoria.trim(),
      capa_url: capaUrlFinal,
      exemplares_total: qtd,
      exemplares_disponiveis: qtd,
    });

    setEnviandoLivro(false);

    if (error) {
      alert('Erro ao cadastrar livro: ' + error.message);
    } else {
      setTitulo('');
      setAutor('');
      setEditora('');
      setQtd(1);
      setArquivoCapa(null);
      setModalNovoLivro(false);
      carregarDados(session.user.id);
    }
  }

  // FUNÇÕES DE EDIÇÃO E EXCLUSÃO DE LIVROS (ADMIN)
  function abrirModalEdicaoLivro(livro: Livro) {
    setLivroEditando(livro);
    setEditTitulo(livro.titulo);
    setEditAutor(livro.autor);
    setEditEditora(livro.editora || '');
    setEditCategoria(livro.categoria || '');
    setEditQtdTotal(livro.exemplares_total);
    setEditArquivoCapa(null);
  }

  async function salvarEdicaoLivro(e: React.FormEvent) {
    e.preventDefault();
    if (!session || !livroEditando) return;

    const emprestadosNoMomento =
      livroEditando.exemplares_total - livroEditando.exemplares_disponiveis;

    if (editQtdTotal < emprestadosNoMomento) {
      alert(
        `Não é possível reduzir para ${editQtdTotal} exemplar(es), pois há ${emprestadosNoMomento} exemplar(es) emprestado(s) no momento.`
      );
      return;
    }

    setSalvandoEdicao(true);
    let capaUrlAtualizada = livroEditando.capa_url;

    if (editArquivoCapa) {
      const extensao = editArquivoCapa.name.split('.').pop();
      const nomeArquivo = `${Date.now()}-${Math.random().toString(36).substring(2)}.${extensao}`;

      const { error: uploadError } = await supabase.storage
        .from('capas')
        .upload(nomeArquivo, editArquivoCapa);

      if (uploadError) {
        alert('Erro ao enviar nova capa: ' + uploadError.message);
        setSalvandoEdicao(false);
        return;
      }

      const { data: urlData } = supabase.storage.from('capas').getPublicUrl(nomeArquivo);
      capaUrlAtualizada = urlData.publicUrl;
    }

    const novosDisponiveis = editQtdTotal - emprestadosNoMomento;

    const { error } = await supabase
      .from('livros')
      .update({
        titulo: editTitulo.trim(),
        autor: editAutor.trim(),
        editora: editEditora.trim(),
        categoria: editCategoria.trim(),
        capa_url: capaUrlAtualizada,
        exemplares_total: editQtdTotal,
        exemplares_disponiveis: novosDisponiveis,
      })
      .eq('id', livroEditando.id);

    setSalvandoEdicao(false);

    if (error) {
      alert('Erro ao atualizar livro: ' + error.message);
    } else {
      alert('Livro atualizado com sucesso!');
      setLivroEditando(null);
      setEditArquivoCapa(null);
      carregarDados(session.user.id);
    }
  }

  async function excluirLivro(livro: Livro) {
    if (!session) return;

    const emprestadosNoMomento = livro.exemplares_total - livro.exemplares_disponiveis;
    if (emprestadosNoMomento > 0) {
      alert(
        `Não é possível excluir "${livro.titulo}" porque existem ${emprestadosNoMomento} exemplar(es) emprestado(s) no momento. Registre a devolução antes de excluir.`
      );
      return;
    }

    const confirmou = confirm(
      `Tem certeza que deseja excluir permanentemente o livro "${livro.titulo}" do acervo?`
    );
    if (!confirmou) return;

    const { error } = await supabase.from('livros').delete().eq('id', livro.id);

    if (error) {
      alert('Erro ao excluir livro: ' + error.message);
    } else {
      alert('Livro removido do catálogo.');
      carregarDados(session.user.id);
    }
  }

  // FUNÇÕES DE GESTÃO DE MEMBROS E SOLICITAÇÕES (ADMIN)
  async function abrirModalMembros() {
    setModalMembros(true);
    await carregarMembros();
  }

  async function carregarMembros() {
    if (!session?.access_token) return;
    setCarregandoMembros(true);
    const res = await fetch('/api/admin/membros', {
      headers: { Authorization: `Bearer ${session.access_token}` }, }); const data = await res.json(); setCarregandoMembros(false);  if (!res.ok) { alert(data.error \vert{}\vert{} 'Erro ao carregar membros.'); } else { setMembros(data.membros \vert{}\vert{} []); const listaSol = data.solicitacoes \vert{}\vert{} []; setSolicitacoes(listaSol); setAbaModalMembros(listaSol.length > 0 ? 'solicitacoes' : 'membros'); } }  async function processarSolicitacao(solicitacaoId: string, decisao: 'aprovar' \vert{} 'recusar') { if (!session?.access_token) return; setProcessandoSolId(solicitacaoId);  const res = await fetch('/api/admin/membros', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({
        acao: 'processar_solicitacao',
        solicitacao_id: solicitacaoId,
        decisao,
      }),
    });

    const data = await res.json();
    setProcessandoSolId(null);

    if (!res.ok) {
      alert('Erro ao processar solicitação: ' + (data.error || 'Falha desconhecida'));
    } else {
      carregarMembros();
    }
  }

  async function cadastrarCadete(e: React.FormEvent) {
    e.preventDefault();
    if (!session?.access_token) return;
    if (!novaTurmaSubunidade) {
      alert('Selecione a Turma / Subunidade do cadete.');
      return;
    }
    setSalvandoCadete(true);

    const res = await fetch('/api/admin/membros', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`, }, body: JSON.stringify({ email: novoEmailCadete, password: novaSenhaCadete, nome_guerra: novoNomeGuerra, turma_subunidade: novaTurmaSubunidade, is_admin: novoIsAdmin, }), });  const data = await res.json(); setSalvandoCadete(false);  if (!res.ok) { alert('Erro ao cadastrar cadete: ' + (data.error \vert{}\vert{} 'Falha desconhecida')); } else { alert(`Cadete ${novoNomeGuerra} cadastrado com sucesso!`);
      setNovoEmailCadete('');
      setNovaSenhaCadete('');
      setNovoNomeGuerra('');
      setNovaTurmaSubunidade('');
      setNovoIsAdmin(false);
      carregarMembros();
    }
  }

  async function alternarAdminMembro(membro: Perfil) {
    if (!session?.access_token) return;
    if (membro.id === session.user.id) {
      alert('Você não pode remover sua própria permissão de administradora.');
      return;
    }

    const res = await fetch('/api/admin/membros', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ id: membro.id, is_admin: !membro.is_admin }),
    });

    if (res.ok) {
      carregarMembros();
    } else {
      const data = await res.json();
      alert(data.error || 'Erro ao alterar permissão.');
    }
  }

  async function excluirMembro(membro: Perfil) {
    if (!session?.access_token) return;
    if (!confirm(`Deseja realmente remover o acesso de ${membro.nome_guerra}?`)) return;

    const res = await fetch(`/api/admin/membros?id=${membro.id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${session.access_token}` },
    });

    if (res.ok) {
      carregarMembros();
    } else {
      const data = await res.json();
      alert(data.error || 'Erro ao excluir membro.');
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-slate-50 text-blue-950">
        <img
          src="/logo-clube.png"
          alt="Logo Clube Literário Agulhas Negras"
          className="w-16 h-16 rounded-full object-contain shadow border-2 border-amber-400 bg-[#0B2273]"
        />
        <p className="text-sm font-medium">Carregando acervo...</p>
      </div>
    );
  }

  // TELA DE LOGIN + CADASTRO DE MEMBROS
  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-b from-[#061447] via-[#0B2273] to-[#081957]">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border-t-4 border-amber-400 p-6 space-y-5">
          <div className="text-center space-y-2">
            <img
              src="/logo-clube.png"
              alt="Clube Literário Agulhas Negras"
              className="w-24 h-24 mx-auto rounded-full object-contain shadow-md border-2 border-amber-400 bg-[#0B2273]"
            />
            <h1 className="text-xl font-extrabold text-[#0B2273] tracking-tight">
              CLUBE LITERÁRIO AGULHAS NEGRAS
            </h1>
            <p className="text-xs text-slate-500">
              Sistema Oficial de Acervo, Empréstimos e Resenhas • AMAN
            </p>
          </div>

          {/* Seletor: Entrar / Fazer Cadastro */}
          <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl text-xs font-semibold">
            <button
              type="button"
              onClick={() => setModoAcesso('login')}
              className={`py-2 rounded-lg transition ${
                modoAcesso === 'login'
                  ? 'bg-[#0B2273] text-amber-300 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Entrar
            </button>
            <button
              type="button"
              onClick={() => setModoAcesso('cadastro')}
              className={`py-2 rounded-lg transition ${
                modoAcesso === 'cadastro'
                  ? 'bg-[#0B2273] text-amber-300 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Fazer Cadastro
            </button>
          </div>

          {modoAcesso === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  E-mail cadastrado
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seu.email@exemplo.com"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0B2273]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Senha
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0B2273]"
                />
              </div>

              {authError && (
                <p className="text-xs text-red-600 bg-red-50 p-2.5 rounded-lg">{authError}</p>
              )}

              <button
                type="submit"
                className="w-full py-2.5 bg-[#0B2273] hover:bg-[#081957] text-amber-300 font-bold rounded-lg transition shadow"
              >
                Entrar no Acervo
              </button>
            </form>
          ) : (
            <form onSubmit={handleEnviarCadastro} className="space-y-3">
              <div className="bg-sky-50 border border-sky-200 rounded-xl p-2.5 text-xs text-sky-950">
                <p>
                  <strong>Cadastro de Membro:</strong> Preencha seus dados abaixo e crie sua
                  senha. Assim que a Coordenação validar seu cadastro, seu acesso será liberado.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nome de Guerra *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex.: Cad Silva"
                    value={solNomeGuerra}
                    onChange={(e) => setSolNomeGuerra(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0B2273]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Ano / Curso / Turma (SU) *
                  </label>
                  <select
                    required
                    value={solTurmaSubunidade}
                    onChange={(e) => setSolTurmaSubunidade(e.target.value)}
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0B2273]"
                  >
                    <option value="">Selecione sua turma...</option>
                    {TURMAS_AMAN.map((grupo) => (
                      <optgroup key={grupo.grupo} label={grupo.grupo}>
                        {grupo.opcoes.map((opcao) => (
                          <option key={opcao} value={opcao}>
                            {opcao}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  WhatsApp (com DDD) *
                </label>
                <input
                  type="tel"
                  required
                  placeholder="Ex.: (24) 99999-9999"
                  value={solTelefone}
                  onChange={(e) => setSolTelefone(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0B2273]"
                />
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Usado para adicioná-lo(a) ao grupo oficial do Clube Literário.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  E-mail para acesso *
                </label>
                <input
                  type="email"
                  required
                  placeholder="cadete@exemplo.com"
                  value={solEmail}
                  onChange={(e) => setSolEmail(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0B2273]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Crie uma senha de acesso *
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="Mínimo 6 caracteres"
                  value={solSenha}
                  onChange={(e) => setSolSenha(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0B2273]"
                />
              </div>

              <button
                type="submit"
                disabled={enviandoSolicitacao}
                className="w-full py-2.5 bg-[#0B2273] hover:bg-[#081957] text-amber-300 font-bold rounded-lg transition shadow"
              >
                {enviandoSolicitacao ? 'Enviando...' : 'Solicitar Cadastro'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  const livrosFiltrados = livros.filter(
    (l) =>
      l.titulo.toLowerCase().includes(busca.toLowerCase()) ||
      l.autor.toLowerCase().includes(busca.toLowerCase()) ||
      (l.editora && l.editora.toLowerCase().includes(busca.toLowerCase()))
  );

  const meusEmprestimos = emprestimos.filter((e) => e.usuario_id === session.user.id);

  return (
    <div className="min-h-screen pb-16 bg-slate-50">
      {/* Cabeçalho Institucional Azul-Marinho & Ouro */}
      <header className="bg-[#0B2273] text-white px-4 py-3.5 shadow-md border-b-2 border-amber-400">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/logo-clube.png"
              alt="Logo Clube Literário AMAN"
              className="w-11 h-11 rounded-full object-contain border-2 border-amber-400 shrink-0 shadow bg-[#0B2273]"
            />
            <div className="min-w-0">
              <h1 className="font-extrabold text-base sm:text-lg text-amber-300 leading-tight truncate">
                Clube Literário AMAN
              </h1>
              <p className="text-xs text-sky-200 truncate">
                {perfil ? `${perfil.nome_guerra} •${perfil.turma_subunidade}` : 'Membro'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {perfil?.is_admin && (
              <>
                <button
                  onClick={abrirModalMembros}
                  className="flex items-center gap-1 bg-[#143299] hover:bg-[#1a3eb8] border border-amber-400/50 text-amber-200 px-2.5 py-1.5 rounded-lg text-xs font-semibold"
                  title="Gerenciar Cadetes e Solicitações"
                >
                  <Users className="w-4 h-4" /> Membros
                </button>
                <button
                  onClick={() => setModalNovoLivro(true)}
                  className="flex items-center gap-1 bg-amber-400 hover:bg-amber-300 text-[#0B2273] px-2.5 py-1.5 rounded-lg text-xs font-bold"
                >
                  <Plus className="w-4 h-4" /> Livro
                </button>
              </>
            )}
            <button
              onClick={handleLogout}
              className="p-2 text-sky-200 hover:text-amber-300"
              title="Sair"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Navegação por Abas */}
      <div className="max-w-3xl mx-auto px-4 pt-4">
        <div className="grid grid-cols-3 gap-2 bg-slate-200/80 p-1 rounded-xl text-sm font-semibold">
          <button
            onClick={() => setAba('catalogo')}
            className={`py-2 rounded-lg transition ${
              aba === 'catalogo'
                ? 'bg-[#0B2273] text-amber-300 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Catálogo ({livros.length})
          </button>
          <button
            onClick={() => setAba('meus')}
            className={`py-2 rounded-lg transition ${
              aba === 'meus'
                ? 'bg-[#0B2273] text-amber-300 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Comigo ({meusEmprestimos.length})
          </button>
          <button
            onClick={() => setAba('ativos')}
            className={`py
