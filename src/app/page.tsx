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
} from 'lucide-react';

interface Perfil {
  id: string;
  nome_guerra: string;
  turma_subunidade: string;
  is_admin: boolean;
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

  // Estados de Login
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');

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

  // Modal de Confirmação de Devolução + Vistoria de Devolução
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

  // Modal Gestão de Membros (Admin)
  const [modalMembros, setModalMembros] = useState(false);
  const [membros, setMembros] = useState<Perfil[]>([]);
  const [carregandoMembros, setCarregandoMembros] = useState(false);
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
      alert(`Empréstimo renovado com sucesso!\nNovo prazo de devolução: ${novaDataFormatada}.`);
      carregarDados(session.user.id);
    }
  }

  function abrirModalDevolucao(emp: Emprestimo) {
    setEmprestimoDevolvendo(emp);
    setObsDevolucao('');
  }

  async function confirmarDevolucao(e: React.FormEvent) {
    e.preventDefault();
    if (!session || !emprestimoDevolvendo) return;

    setSalvandoDevolucao(true);
    const { error } = await supabase
      .from('emprestimos')
      .update({
        status: 'devolvido',
        data_devolucao: new Date().toISOString(),
        observacoes_devolucao: obsDevolucao.trim() || 'Devolvido sem novas avarias.',
      })
      .eq('id', emprestimoDevolvendo.id);

    setSalvandoDevolucao(false);

    if (error) {
      alert('Erro ao devolver: ' + error.message);
    } else {
      alert('Devolução e vistoria confirmadas! O exemplar já está disponível no catálogo.');
      setEmprestimoDevolvendo(null);
      setObsDevolucao('');
      carregarDados(session.user.id);
    }
  }

  async function abrirComentarios(livro: Livro) {
    setLivroSelecionado(livro);
    const { data } = await supabase
      .from('comentarios')
      .select('*, perfis(nome_guerra, turma_subunidade)')
      .eq('livro_id', livro.id)
      .order('criado_em', { ascending: false });

    setComentarios((data as Comentario[]) || []);
  }

  async function enviarComentario(e: React.FormEvent) {
    e.preventDefault();
    if (!session || !livroSelecionado || !novoTexto.trim()) return;

    const { error } = await supabase.from('comentarios').insert({
      livro_id: livroSelecionado.id,
      usuario_id: session.user.id,
      nota: novaNota,
      texto: novoTexto.trim(),
    });

    if (error) {
      alert('Erro ao publicar comentário: ' + error.message);
    } else {
      setNovoTexto('');
      setNovaNota(5);
      abrirComentarios(livroSelecionado);
    }
  }

  async function cadastrarLivro(e: React.FormEvent) {
    e.preventDefault();
    if (!session) return;
    setEnviandoLivro(true);

    let capaUrlFinal: string | null = null;

    if (arquivoCapa) {
      const extensao = arquivoCapa.name.split('.').pop();
      const nomeArquivo = `${Date.now()}-${Math.random().toString(36).substring(2)}.${extensao}`;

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

  // FUNÇÕES DE GESTÃO DE MEMBROS (ADMIN)
  async function abrirModalMembros() {
    setModalMembros(true);
    await carregarMembros();
  }

  async function carregarMembros() {
    if (!session?.access_token) return;
    setCarregandoMembros(true);
    const res = await fetch('/api/admin/membros', {
      headers: { Authorization: `Bearer ${session.access_token}` },
    });
    const data = await res.json();
    setCarregandoMembros(false);

    if (!res.ok) {
      alert(data.error || 'Erro ao carregar membros.');
    } else {
      setMembros(data.membros || []);
    }
  }

  async function cadastrarCadete(e: React.FormEvent) {
    e.preventDefault();
    if (!session?.access_token) return;
    setSalvandoCadete(true);

    const res = await fetch('/api/admin/membros', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({
        email: novoEmailCadete,
        password: novaSenhaCadete,
        nome_guerra: novoNomeGuerra,
        turma_subunidade: novaTurmaSubunidade,
        is_admin: novoIsAdmin,
      }),
    });

    const data = await res.json();
    setSalvandoCadete(false);

    if (!res.ok) {
      alert('Erro ao cadastrar cadete: ' + (data.error || 'Falha desconhecida'));
    } else {
      alert(`Cadete ${novoNomeGuerra} cadastrado com sucesso!`);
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

    const res = await fetch(`/api/admin/membros?id=${membro.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${session.access_token}` },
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
      <div className="min-h-screen flex items-center justify-center text-slate-600">
        Carregando acervo...
      </div>
    );
  }

  // TELA DE LOGIN
  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-slate-900">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-6 space-y-6">
          <div className="text-center space-y-2">
            <div className="inline-flex p-3 rounded-full bg-emerald-100 text-emerald-800">
              <BookOpen className="w-8 h-8" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900">Clube Literário AMAN</h1>
            <p className="text-sm text-slate-500">
              Acesso restrito aos cadetes membros do clube
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                E-mail cadastrado
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu.email@exemplo.com"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Senha
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>

            {authError && (
              <p className="text-sm text-red-600 bg-red-50 p-2 rounded">{authError}</p>
            )}

            <button
              type="submit"
              className="w-full py-2.5 bg-emerald-800 hover:bg-emerald-900 text-white font-semibold rounded-lg transition"
            >
              Entrar no Acervo
            </button>
          </form>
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
    <div className="min-h-screen pb-16">
      {/* Cabeçalho */}
      <header className="bg-emerald-900 text-white px-4 py-4 shadow">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-2">
          <div>
            <h1 className="font-bold text-lg flex items-center gap-2">
              <BookOpen className="w-5 h-5" /> Clube Literário AMAN
            </h1>
            <p className="text-xs text-emerald-200">
              {perfil ? `${perfil.nome_guerra} • ${perfil.turma_subunidade}` : 'Membro'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {perfil?.is_admin && (
              <>
                <button
                  onClick={abrirModalMembros}
                  className="flex items-center gap-1 bg-emerald-800 hover:bg-emerald-700 border border-emerald-600 px-2.5 py-1.5 rounded-lg text-xs font-medium"
                  title="Gerenciar Cadetes Membros"
                >
                  <Users className="w-4 h-4" /> Membros
                </button>
                <button
                  onClick={() => setModalNovoLivro(true)}
                  className="flex items-center gap-1 bg-emerald-700 hover:bg-emerald-600 px-2.5 py-1.5 rounded-lg text-xs font-medium"
                >
                  <Plus className="w-4 h-4" /> Livro
                </button>
              </>
            )}
            <button
              onClick={handleLogout}
              className="p-2 text-emerald-200 hover:text-white"
              title="Sair"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Navegação por Abas */}
      <div className="max-w-3xl mx-auto px-4 pt-4">
        <div className="grid grid-cols-3 gap-2 bg-slate-200 p-1 rounded-xl text-sm font-medium">
          <button
            onClick={() => setAba('catalogo')}
            className={`py-2 rounded-lg transition ${
              aba === 'catalogo' ? 'bg-white text-emerald-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Catálogo ({livros.length})
          </button>
          <button
            onClick={() => setAba('meus')}
            className={`py-2 rounded-lg transition ${
              aba === 'meus' ? 'bg-white text-emerald-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Comigo ({meusEmprestimos.length})
          </button>
          <button
            onClick={() => setAba('ativos')}
            className={`py-2 rounded-lg transition ${
              aba === 'ativos' ? 'bg-white text-emerald-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Emprestados ({emprestimos.length})
          </button>
        </div>

        {/* ABA 1: CATÁLOGO */}
        {aba === 'catalogo' && (
          <div className="mt-4 space-y-4">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input
                type="text"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Buscar por título, autor ou editora..."
                className="w-full pl-9 pr-4 py-2 bg-white border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>

            <div className="space-y-3">
              {livrosFiltrados.map((livro) => {
                const disponivel = livro.exemplares_disponiveis > 0;
                const jaPeguei = meusEmprestimos.some((e) => e.livro_id === livro.id);

                return (
                  <div
                    key={livro.id}
                    className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col gap-3"
                  >
                    <div className="flex gap-3">
                      <div className="w-16 h-24 rounded-lg bg-slate-100 border border-slate-200 shrink-0 overflow-hidden flex items-center justify-center">
                        {livro.capa_url ? (
                          <img
                            src={livro.capa_url}
                            alt={`Capa de ${livro.titulo}`}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <BookOpen className="w-6 h-6 text-slate-400" />
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h2 className="font-bold text-slate-900 leading-snug">{livro.titulo}</h2>

                          {/* Controles Admin: Editar e Excluir Livro */}
                          {perfil?.is_admin && (
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                onClick={() => abrirModalEdicaoLivro(livro)}
                                title="Editar livro"
                                className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-emerald-800 transition"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => excluirLivro(livro)}
                                title="Excluir livro"
                                className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 transition"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>

                        <p className="text-sm text-slate-700 mt-0.5">{livro.autor}</p>
                        <p className="text-xs text-slate-500">
                          Editora: {livro.editora || 'Não informada'} • {livro.categoria}
                        </p>

                        <div className="mt-2">
                          <span
                            className={`inline-block text-xs px-2.5 py-0.5 rounded-full font-semibold ${
                              disponivel
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {livro.exemplares_disponiveis === 0
                              ? `0 cópias disponíveis (de ${livro.exemplares_total})`
                              : livro.exemplares_disponiveis === 1
                              ? `1 cópia disponível (de ${livro.exemplares_total})`
                              : `${livro.exemplares_disponiveis} cópias disponíveis (de ${livro.exemplares_total})`}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                      <button
                        onClick={() => abrirComentarios(livro)}
                        className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-slate-300 text-slate-700 text-xs font-medium hover:bg-slate-50"
                      >
                        <MessageSquare className="w-4 h-4" /> Resenhas
                      </button>

                      {jaPeguei ? (
                        <span className="flex-1 text-center py-2 px-3 rounded-lg bg-slate-100 text-slate-600 text-xs font-medium">
                          Já está com você
                        </span>
                      ) : (
                        <button
                          disabled={!disponivel}
                          onClick={() => abrirModalEmprestimo(livro)}
                          className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold text-white transition ${
                            disponivel
                              ? 'bg-emerald-800 hover:bg-emerald-900'
                              : 'bg-slate-300 cursor-not-allowed'
                          }`}
                        >
                          {disponivel ? 'Pegar Emprestado' : 'Indisponível'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ABA 2: MEUS EMPRÉSTIMOS */}
        {aba === 'meus' && (
          <div className="mt-4 space-y-3">
            {meusEmprestimos.length === 0 ? (
              <p className="text-center text-sm text-slate-500 py-8">
                Você não possui nenhum livro emprestado no momento.
              </p>
            ) : (
              meusEmprestimos.map((emp) => {
                const usadas = emp.renovacoes_realizadas ?? 0;
                const limite = emp.limite_renovacoes ?? 2;
                const podeRenovar = usadas < limite;
                const atrasado = new Date(emp.data_prevista + 'T23:59:59') < new Date();

                return (
                  <div
                    key={emp.id}
                    className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-bold text-slate-900">{emp.livros?.titulo}</h3>
                        <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium shrink-0">
                          Renovações: {usadas}/{limite}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">
                        {emp.livros?.autor} • Editora: {emp.livros?.editora}
                      </p>
                      <p
                        className={`text-xs font-medium mt-1.5 flex items-center gap-1 ${
                          atrasado ? 'text-red-600' : 'text-amber-700'
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5" />
                        {atrasado ? 'Prazo vencido em:' : 'Devolução prevista até:'}{' '}
                        {new Date(emp.data_prevista + 'T12:00:00').toLocaleDateString('pt-BR')}
                      </p>
                      {emp.observacoes_estado && (
                        <p className="text-xs text-slate-600 bg-slate-50 p-2 rounded mt-2 border border-slate-100">
                          <strong>Vistoria na retirada:</strong> {emp.observacoes_estado}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <button
                        disabled={!podeRenovar || renovandoId === emp.id}
                        onClick={() => renovarEmprestimo(emp.id)}
                        className={`w-full py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 border transition ${
                          podeRenovar
                            ? 'border-emerald-800 text-emerald-900 bg-emerald-50 hover:bg-emerald-100'
                            : 'border-slate-200 text-slate-400 bg-slate-50 cursor-not-allowed'
                        }`}
                      >
                        <RefreshCw
                          className={`w-3.5 h-3.5 ${renovandoId === emp.id ? 'animate-spin' : ''}`}
                        />
                        {renovandoId === emp.id
                          ? 'Renovando...'
                          : podeRenovar
                          ? `Renovar +30 dias (${limite - usadas} restante${
                              limite - usadas > 1 ? 's' : ''
                            })`
                          : 'Limite de 2 renovações atingido'}
                      </button>

                      <button
                        onClick={() => abrirModalDevolucao(emp)}
                        className="w-full py-2 px-3 bg-emerald-800 hover:bg-emerald-900 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5"
                      >
                        <CheckCircle2 className="w-4 h-4" /> Registrar Devolução
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* ABA 3: LIVROS EM CIRCULAÇÃO NO CLUBE */}
        {aba === 'ativos' && (
          <div className="mt-4 space-y-3">
            {emprestimos.length === 0 ? (
              <p className="text-center text-sm text-slate-500 py-8">
                Todos os livros do acervo estão disponíveis na estante.
              </p>
            ) : (
              emprestimos.map((emp) => {
                const usadas = emp.renovacoes_realizadas ?? 0;
                const limite = emp.limite_renovacoes ?? 2;
                const atrasado = new Date(emp.data_prevista + 'T23:59:59') < new Date();

                return (
                  <div
                    key={emp.id}
                    className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-bold text-slate-900 text-sm">{emp.livros?.titulo}</h3>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                        Renovações: {usadas}/{limite}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 flex items-center gap-1">
                      <UserCheck className="w-3.5 h-3.5 text-emerald-700" /> Com:{' '}
                      <strong>{emp.perfis?.nome_guerra}</strong> ({emp.perfis?.turma_subunidade})
                    </p>
                    <p
                      className={`text-xs ${
                        atrasado ? 'text-red-600 font-semibold' : 'text-slate-500'
                      }`}
                    >
                      Previsão de retorno:{' '}
                      {new Date(emp.data_prevista + 'T12:00:00').toLocaleDateString('pt-BR')}
                      {atrasado ? ' (Atrasado)' : ''}
                    </p>
                    {emp.observacoes_estado && (
                      <p className="text-xs text-slate-500 italic">
                        Estado registrado: {emp.observacoes_estado}
                      </p>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* MODAL DE CONFIRMAÇÃO DE EMPRÉSTIMO + REGISTRO DE DEFEITOS */}
      {livroEmprestimo && (
        <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center p-4 z-50">
          <div className="bg-white w-full max-w-md rounded-2xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-bold text-slate-900">Confirmar Empréstimo</h3>
                <p className="text-xs text-slate-500">{livroEmprestimo.titulo}</p>
              </div>
              <button onClick={() => setLivroEmprestimo(null)}>
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-start gap-2.5 text-xs text-amber-900">
              <Clock className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
              <div>
                <p className="font-semibold">Prazo de empréstimo: 30 dias (até 2 renovações)</p>
                <p className="mt-0.5">
                  Devolução prevista até{' '}
                  <strong>
                    {new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString('pt-BR')}
                  </strong>
                  .
                </p>
              </div>
            </div>

            <form onSubmit={confirmarEmprestimo} className="space-y-3">
              <div>
                <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  Observação de defeitos antes do empréstimo (opcional)
                </label>
                <textarea
                  rows={3}
                  value={defeitosObservados}
                  onChange={(e) => setDefeitosObservados(e.target.value)}
                  placeholder="Ex.: Mancha na capa, página 42 com pequeno rasgo, grifos a lápis... (Deixe em branco se o exemplar estiver íntegro)"
                  className="w-full p-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
                />
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setLivroEmprestimo(null)}
                  className="flex-1 py-2.5 border border-slate-300 text-slate-700 rounded-lg text-xs font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvandoEmprestimo}
                  className="flex-1 py-2.5 bg-emerald-800 hover:bg-emerald-900 text-white rounded-lg text-xs font-semibold"
                >
                  {salvandoEmprestimo ? 'Registrando...' : 'Confirmar Retirada'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL DE CONFIRMAÇÃO DE DEVOLUÇÃO + VISTORIA DE RETORNO */}
      {emprestimoDevolvendo && (
        <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center p-4 z-50">
          <div className="bg-white w-full max-w-md rounded-2xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-bold text-slate-900">Vistoria e Devolução</h3>
                <p className="text-xs text-slate-500">{emprestimoDevolvendo.livros?.titulo}</p>
              </div>
              <button onClick={() => setEmprestimoDevolvendo(null)}>
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            {emprestimoDevolvendo.observacoes_estado && (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-700">
                <p className="font-semibold text-slate-800 mb-0.5">
                  Registro da vistoria na retirada:
                </p>
                <p>{emprestimoDevolvendo.observacoes_estado}</p>
              </div>
            )}

            <form onSubmit={confirmarDevolucao} className="space-y-3">
              <div>
                <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  Observações de estado ou novas avarias na devolução (opcional)
                </label>
                <textarea
                  rows={3}
                  value={obsDevolucao}
                  onChange={(e) => setObsDevolucao(e.target.value)}
                  placeholder="Deixe em branco se o livro está sendo devolvido nas mesmas condições da retirada, ou descreva qualquer nova avaria..."
                  className="w-full p-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
                />
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setEmprestimoDevolvendo(null)}
                  className="flex-1 py-2.5 border border-slate-300 text-slate-700 rounded-lg text-xs font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvandoDevolucao}
                  className="flex-1 py-2.5 bg-emerald-800 hover:bg-emerald-900 text-white rounded-lg text-xs font-semibold"
                >
                  {salvandoDevolucao ? 'Confirmando...' : 'Concluir Devolução'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL DE COMENTÁRIOS E RESENHAS */}
      {livroSelecionado && (
        <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center p-4 z-50">
          <div className="bg-white w-full max-w-lg rounded-2xl max-h-[85vh] flex flex-col overflow-hidden">
            <div className="p-4 border-b flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900">{livroSelecionado.titulo}</h3>
                <p className="text-xs text-slate-500">Comentários e avaliações dos cadetes</p>
              </div>
              <button onClick={() => setLivroSelecionado(null)}>
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto space-y-4 flex-1">
              <form onSubmit={enviarComentario} className="bg-slate-50 p-3 rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-700">Sua avaliação:</span>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        type="button"
                        key={n}
                        onClick={() => setNovaNota(n)}
                        className="p-0.5"
                      >
                        <Star
                          className={`w-5 h-5 ${
                            n <= novaNota ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <textarea
                  required
                  rows={2}
                  value={novoTexto}
                  onChange={(e) => setNovoTexto(e.target.value)}
                  placeholder="Escreva suas impressões sobre a obra..."
                  className="w-full p-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
                />

                <button
                  type="submit"
                  className="w-full py-2 bg-emerald-800 text-white rounded-lg text-xs font-semibold"
                >
                  Publicar Comentário
                </button>
              </form>

              <div className="space-y-3">
                {comentarios.length === 0 ? (
                  <p className="text-center text-xs text-slate-400 py-4">
                    Ainda não há comentários para este livro. Seja o primeiro!
                  </p>
                ) : (
                  comentarios.map((c) => (
                    <div key={c.id} className="border-b border-slate-100 pb-3 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-800">
                          {c.perfis?.nome_guerra}{' '}
                          <span className="font-normal text-slate-400">
                            ({c.perfis?.turma_subunidade})
                          </span>
                        </span>
                        <span className="text-xs text-amber-500 font-semibold">
                          {'★'.repeat(c.nota)}
                        </span>
                      </div>
                      <p className="text-sm text-slate-700">{c.texto}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL CADASTRO DE NOVO LIVRO (SOMENTE ADMIN) */}
      {modalNovoLivro && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white w-full max-w-md rounded-2xl p-5 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900">Cadastrar Novo Livro</h3>
              <button onClick={() => setModalNovoLivro(false)}>
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            <form onSubmit={cadastrarLivro} className="space-y-3">
              <div>
                <label className="text-xs font-medium text-slate-700">Título *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex.: A Arte da Guerra"
                  value={titulo}
                  onChange={(e) => setTitulo(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg text-sm mt-1"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-700">Autor *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex.: Sun Tzu"
                  value={autor}
                  onChange={(e) => setAutor(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg text-sm mt-1"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-700">Editora *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex.: Martins Fontes, Bibliex..."
                  value={editora}
                  onChange={(e) => setEditora(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg text-sm mt-1"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-700">Categoria</label>
                <input
                  type="text"
                  placeholder="Ex.: História Militar, Literatura"
                  value={categoria}
                  onChange={(e) => setCategoria(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg text-sm mt-1"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-700">
                  Quantidade de exemplares *
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={qtd}
                  onChange={(e) => setQtd(Number(e.target.value))}
                  className="w-full px-3 py-2 border rounded-lg text-sm mt-1"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-700 block mb-1">
                  Foto da capa (opcional)
                </label>
                <label className="flex items-center justify-center gap-2 w-full py-2.5 px-3 border border-dashed border-slate-300 rounded-lg text-xs text-slate-600 cursor-pointer hover:bg-slate-50">
                  <ImagePlus className="w-4 h-4 text-emerald-700" />
                  {arquivoCapa ? arquivoCapa.name : 'Selecionar imagem ou tirar foto'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setArquivoCapa(e.target.files?.[0] || null)}
                    className="hidden"
                  />
                </label>
              </div>

              <button
                type="submit"
                disabled={enviandoLivro}
                className="w-full py-2.5 bg-emerald-800 hover:bg-emerald-900 text-white rounded-lg text-xs font-semibold"
              >
                {enviandoLivro ? 'Salvando...' : 'Salvar Livro no Acervo'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL EDITAR LIVRO (SOMENTE ADMIN) */}
      {livroEditando && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white w-full max-w-md rounded-2xl p-5 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900">Editar Livro</h3>
                <p className="text-xs text-slate-500">Atualize os dados ou exemplares da obra</p>
              </div>
              <button onClick={() => setLivroEditando(null)}>
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            <form onSubmit={salvarEdicaoLivro} className="space-y-3">
              <div>
                <label className="text-xs font-medium text-slate-700">Título *</label>
                <input
                  type="text"
                  required
                  value={editTitulo}
                  onChange={(e) => setEditTitulo(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg text-sm mt-1"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-700">Autor *</label>
                <input
                  type="text"
                  required
                  value={editAutor}
                  onChange={(e) => setEditAutor(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg text-sm mt-1"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-700">Editora *</label>
                <input
                  type="text"
                  required
                  value={editEditora}
                  onChange={(e) => setEditEditora(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg text-sm mt-1"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-700">Categoria</label>
                <input
                  type="text"
                  value={editCategoria}
                  onChange={(e) => setEditCategoria(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg text-sm mt-1"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-700">
                  Quantidade total de exemplares *
                </label>
                <input
                  type="number"
                  min={Math.max(
                    1,
                    livroEditando.exemplares_total - livroEditando.exemplares_disponiveis
                  )}
                  required
                  value={editQtdTotal}
                  onChange={(e) => setEditQtdTotal(Number(e.target.value))}
                  className="w-full px-3 py-2 border rounded-lg text-sm mt-1"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  Emprestados no momento:{' '}
                  <strong>
                    {livroEditando.exemplares_total - livroEditando.exemplares_disponiveis}
                  </strong>{' '}
                  • Novos disponíveis após salvar:{' '}
                  <strong>
                    {Math.max(
                      0,
                      editQtdTotal -
                        (livroEditando.exemplares_total - livroEditando.exemplares_disponiveis)
                    )}
                  </strong>
                </p>
              </div>

              <div>
                <label className="text-xs font-medium text-slate-700 block mb-1">
                  Trocar foto da capa (opcional)
                </label>
                <label className="flex items-center justify-center gap-2 w-full py-2.5 px-3 border border-dashed border-slate-300 rounded-lg text-xs text-slate-600 cursor-pointer hover:bg-slate-50">
                  <ImagePlus className="w-4 h-4 text-emerald-700" />
                  {editArquivoCapa
                    ? editArquivoCapa.name
                    : 'Selecionar nova imagem (mantém a atual se vazio)'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setEditArquivoCapa(e.target.files?.[0] || null)}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setLivroEditando(null)}
                  className="flex-1 py-2.5 border border-slate-300 text-slate-700 rounded-lg text-xs font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvandoEdicao}
                  className="flex-1 py-2.5 bg-emerald-800 hover:bg-emerald-900 text-white rounded-lg text-xs font-semibold"
                >
                  {salvandoEdicao ? 'Salvando...' : 'Salvar Alterações'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL GESTÃO DE MEMBROS (SOMENTE ADMIN) */}
      {modalMembros && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white w-full max-w-lg rounded-2xl p-5 space-y-4 max-h-[90vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="font-bold text-slate-900 flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-emerald-800" /> Membros do Clube Literário
                </h3>
                <p className="text-xs text-slate-500">
                  Cadastre cadetes e gerencie permissões de administração
                </p>
              </div>
              <button onClick={() => setModalMembros(false)}>
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            <div className="overflow-y-auto space-y-4 pr-1">
              {/* Formulário Novo Cadete */}
              <form
                onSubmit={cadastrarCadete}
                className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-3"
              >
                <p className="text-xs font-bold text-slate-800">Cadastrar Novo Cadete</p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-xs font-medium text-slate-700">Nome de Guerra *</label>
                    <input
                      type="text"
                      required
                      placeholder="Ex.: Cad Silva"
                      value={novoNomeGuerra}
                      onChange={(e) => setNovoNomeGuerra(e.target.value)}
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-sm mt-1 bg-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-700">
                      Ano / Curso ou SU *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ex.: 3º Ano / Inf"
                      value={novaTurmaSubunidade}
                      onChange={(e) => setNovaTurmaSubunidade(e.target.value)}
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-sm mt-1 bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-xs font-medium text-slate-700">E-mail de acesso *</label>
                    <input
                      type="email"
                      required
                      placeholder="cadete@exemplo.com"
                      value={novoEmailCadete}
                      onChange={(e) => setNovoEmailCadete(e.target.value)}
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-sm mt-1 bg-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-700">Senha inicial *</label>
                    <input
                      type="text"
                      required
                      minLength={6}
                      placeholder="Mínimo 6 caracteres"
                      value={novaSenhaCadete}
                      onChange={(e) => setNovaSenhaCadete(e.target.value)}
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-sm mt-1 bg-white"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={novoIsAdmin}
                    onChange={(e) => setNovoIsAdmin(e.target.checked)}
                    className="rounded text-emerald-800 focus:ring-emerald-700"
                  />
                  Conceder acesso de Administrador (pode cadastrar livros e membros)
                </label>

                <button
                  type="submit"
                  disabled={salvandoCadete}
                  className="w-full py-2 bg-emerald-800 hover:bg-emerald-900 text-white rounded-lg text-xs font-semibold"
                >
                  {salvandoCadete ? 'Cadastrando...' : 'Criar Conta do Cadete'}
                </button>
              </form>

              {/* Lista de Membros Cadastrados */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-700">
                  Membros Cadastrados ({membros.length})
                </p>

                {carregandoMembros ? (
                  <p className="text-xs text-slate-500 text-center py-4">Carregando lista...</p>
                ) : (
                  membros.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-200 bg-white"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-semibold text-slate-900 truncate">
                            {m.nome_guerra}
                          </span>
                          {m.is_admin && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-semibold">
                              Admin
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 truncate">{m.turma_subunidade}</p>
                      </div>

                      {m.id !== session.user.id && (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={() => alternarAdminMembro(m)}
                            title={
                              m.is_admin
                                ? 'Remover permissão de Admin'
                                : 'Tornar Administrador'
                            }
                            className={`p-1.5 rounded-lg border text-xs ${
                              m.is_admin
                                ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                                : 'border-slate-200 text-slate-500 hover:bg-slate-50'
                            }`}
                          >
                            <Shield className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => excluirMembro(m)}
                            title="Remover membro"
                            className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
