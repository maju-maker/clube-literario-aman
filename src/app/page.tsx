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
  Tag,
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
];
[
// Lista enxuta e padronizada de gêneros literários
const GENEROS_SUGERIDOS = [
  'Biografia e Memórias',
  'Clássicos da Literatura',
  'Desenvolvimento Pessoal e Liderança',
  'Economia e Geopolítica',
  'Estratégia e História Militar',
  'Ficção Científica e Fantasia',
  'Filosofia e Sociologia',
  'História Geral e do Brasil',
  'Literatura Brasileira',
  'Literatura Estrangeira',
  'Romance',
  'Suspense e Policial',
];

// Converte a string salva no banco ("Gênero 1, Gênero 2") em lista limpa sem duplicatas
function extrairGenerosLivro(categoria?: string | null): string[] {
  if (!categoria || !categoria.trim()) return ['Geral'];
  const lista = categoria
    .split(',')
    .map((g) => g.trim())
    .filter(Boolean);
  return lista.length > 0 ? Array.from(new Set(lista)) : ['Geral'];
}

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

  // Estados do Acervo, Busca e Filtro por Gênero
  const [aba, setAba] = useState<'catalogo' | 'meus' | 'ativos'>('catalogo');
  const [livros, setLivros] = useState<Livro[]>([]);
  const [emprestimos, setEmprestimos] = useState<Emprestimo[]>([]);
  const [busca, setBusca] = useState('');
  const [generoSelecionado, setGeneroSelecionado] = useState<string>('Todos');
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

  // Modal Novo Livro (Admin) - com suporte a múltiplos gêneros
  const [modalNovoLivro, setModalNovoLivro] = useState(false);
  const [titulo, setTitulo] = useState('');
  const [autor, setAutor] = useState('');
  const [editora, setEditora] = useState('');
  const [generosNovoLivro, setGenerosNovoLivro] = useState<string[]>([
    'Estratégia e História Militar',
  ]);
  const [novoGeneroCustom, setNovoGeneroCustom] = useState('');
  const [qtd, setQtd] = useState(1);
  const [arquivoCapa, setArquivoCapa] = useState<File | null>(null);
  const [enviandoLivro, setEnviandoLivro] = useState(false);

  // Modal Editar Livro (Admin) - com suporte a múltiplos gêneros
  const [livroEditando, setLivroEditando] = useState<Livro | null>(null);
  const [editTitulo, setEditTitulo] = useState('');
  const [editAutor, setEditAutor] = useState('');
  const [editEditora, setEditEditora] = useState('');
  const [editGeneros, setEditGeneros] = useState<string[]>([]);
  const [editGeneroCustom, setEditGeneroCustom] = useState('');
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

  // Helpers de seleção múltipla de gêneros
  function toggleGenero(listaAtual: string[], genero: string): string[] {
    if (listaAtual.includes(genero)) {
      return listaAtual.filter((g) => g !== genero);
    }
    return [...listaAtual, genero];
  }

  function adicionarGeneroPersonalizado(
    listaAtual: string[],
    valorDigitado: string,
    setLista: (v: string[]) => void,
    limparInput: (v: string) => void
  ) {
    const limpo = valorDigitado.replace(/,/g, '').trim();
    if (!limpo) return;
    if (!listaAtual.some((g) => g.toLowerCase() === limpo.toLowerCase())) {
      setLista([...listaAtual, limpo]);
    }
    limparInput('');
  }

  async function cadastrarLivro(e: React.FormEvent) {
    e.preventDefault();
    if (!session) return;

    const listaFinal = [...generosNovoLivro];
    const extraLimpo = novoGeneroCustom.replace(/,/g, '').trim();
    if (extraLimpo && !listaFinal.some((g) => g.toLowerCase() === extraLimpo.toLowerCase())) {
      listaFinal.push(extraLimpo);
    }

    if (listaFinal.length === 0) {
      alert('Selecione ou adicione pelo menos um gênero para o livro.');
      return;
    }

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

    const categoriaFormatada = listaFinal
      .sort((a, b) => a.localeCompare(b, 'pt-BR'))
      .join(', ');

    const { error } = await supabase.from('livros').insert({
      titulo: titulo.trim(),
      autor: autor.trim(),
      editora: editora.trim(),
      categoria: categoriaFormatada,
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
      setGenerosNovoLivro(['Estratégia e História Militar']);
      setNovoGeneroCustom('');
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
    setEditGeneros(extrairGenerosLivro(livro.categoria));
    setEditGeneroCustom('');
    setEditQtdTotal(livro.exemplares_total);
    setEditArquivoCapa(null);
  }

  async function salvarEdicaoLivro(e: React.FormEvent) {
    e.preventDefault();
    if (!session || !livroEditando) return;

    const listaFinal = [...editGeneros];
    const extraLimpo = editGeneroCustom.replace(/,/g, '').trim();
    if (extraLimpo && !listaFinal.some((g) => g.toLowerCase() === extraLimpo.toLowerCase())) {
      listaFinal.push(extraLimpo);
    }

    if (listaFinal.length === 0) {
      alert('Selecione ou adicione pelo menos um gênero para o livro.');
      return;
    }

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
    const categoriaFormatada = listaFinal
      .sort((a, b) => a.localeCompare(b, 'pt-BR'))
      .join(', ');

    const { error } = await supabase
      .from('livros')
      .update({
        titulo: editTitulo.trim(),
        autor: editAutor.trim(),
        editora: editEditora.trim(),
        categoria: categoriaFormatada,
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
    setCarregandoMembros(true);

    const [solRes, memRes] = await Promise.all([
      supabase
        .from('solicitacoes_acesso')
        .select('*')
        .eq('status', 'pendente')
        .order('criado_em', { ascending: false }),
      supabase.from('perfis').select('*').order('nome_guerra', { ascending: true }),
    ]);

    setCarregandoMembros(false);

    const listaSol = (solRes.data as SolicitacaoAcesso[]) || [];
    const listaMem = (memRes.data as Perfil[]) || [];

    setSolicitacoes(listaSol);
    setMembros(listaMem);
    setAbaModalMembros(listaSol.length > 0 ? 'solicitacoes' : 'membros');
  }

  async function processarSolicitacao(solicitacaoId: string, decisao: 'aprovar' | 'recusar') {
    if (!session?.access_token) return;
    setProcessandoSolId(solicitacaoId);

    if (decisao === 'recusar') {
      const { error } = await supabase
        .from('solicitacoes_acesso')
        .update({ status: 'recusado' })
        .eq('id', solicitacaoId);

      setProcessandoSolId(null);
      if (error) {
        alert('Erro ao recusar solicitação: ' + error.message);
      } else {
        carregarMembros();
      }
      return;
    }

    const res = await fetch('/api/admin/membros', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({
        acao: 'processar_solicitacao',
        solicitacao_id: solicitacaoId,
        decisao: 'aprovar',
      }),
    });

    const data = await res.json();
    setProcessandoSolId(null);

    if (!res.ok) {
      alert('Erro ao aprovar solicitação: ' + (data.error || 'Falha desconhecida'));
    } else {
      alert('Cadastro aprovado com sucesso! O membro já pode acessar o sistema.');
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
    if (!session) return;
    if (membro.id === session.user.id) {
      alert('Você não pode remover sua própria permissão de administradora.');
      return;
    }

    const { error } = await supabase
      .from('perfis')
      .update({ is_admin: !membro.is_admin })
      .eq('id', membro.id);

    if (!error) {
      carregarMembros();
    } else {
      alert(error.message || 'Erro ao alterar permissão.');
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
        <div className="w-full max-w-md bg-white text-slate-900 rounded-2xl shadow-2xl border-t-4 border-amber-400 p-6 space-y-5">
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
                  className="w-full px-3 py-2 bg-white text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0B2273]"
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
                  className="w-full px-3 py-2 bg-white text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0B2273]"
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
                    className="w-full px-3 py-2 bg-white text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0B2273]"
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
                    className="w-full px-2.5 py-2 bg-white text-slate-900 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0B2273]"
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
                  className="w-full px-3 py-2 bg-white text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0B2273]"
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
                  className="w-full px-3 py-2 bg-white text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0B2273]"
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
                  className="w-full px-3 py-2 bg-white text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0B2273]"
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

  // 1. Extrai todos os gêneros únicos cadastrados nos livros e ordena de A a Z
  const generosDisponiveis = Array.from(
    new Set(livros.flatMap((l) => extrairGenerosLivro(l.categoria)))
  ).sort((a, b) => a.localeCompare(b, 'pt-BR'));

  // Opções disponíveis no seletor múltiplo dos modais de Admin
  const opcoesGenerosAdmin = Array.from(
    new Set([...GENEROS_SUGERIDOS, ...generosDisponiveis])
  ).sort((a, b) => a.localeCompare(b, 'pt-BR'));

  // Garante que se o gênero selecionado deixou de existir, volta para 'Todos'
  const generoAtivo =
    generoSelecionado === 'Todos' || generosDisponiveis.includes(generoSelecionado)
      ? generoSelecionado
      : 'Todos';

  // 2. Filtra por texto (título, autor, editora ou gênero) e pelo gênero clicado, em ordem alfabética (A–Z)
  const livrosFiltrados = livros
    .filter((l) => {
      const generosDoLivro = extrairGenerosLivro(l.categoria);
      const bateGenero = generoAtivo === 'Todos' || generosDoLivro.includes(generoAtivo);
      const termo = busca.toLowerCase().trim();
      const bateTexto =
        !termo ||
        l.titulo.toLowerCase().includes(termo) ||
        l.autor.toLowerCase().includes(termo) ||
        (l.editora && l.editora.toLowerCase().includes(termo)) ||
        generosDoLivro.some((g) => g.toLowerCase().includes(termo));
      return bateGenero && bateTexto;
    })
    .sort((a, b) => a.titulo.localeCompare(b.titulo, 'pt-BR'));

  const meusEmprestimos = emprestimos.filter((e) => e.usuario_id === session.user.id);

  // Seletor múltiplo de gêneros nos modais de Cadastrar e Editar Livro
  function renderSeletorMultiplosGeneros(
    selecionados: string[],
    setSelecionados: (v: string[]) => void,
    valorCustom: string,
    setValorCustom: (v: string) => void
  ) {
    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-xs font-medium text-slate-700">
            Gêneros *{' '}
            <span className="text-slate-400 font-normal">(pode marcar mais de um)</span>
          </label>
          <span className="text-[11px] font-semibold text-[#0B2273]">
            {selecionados.length} selecionado(s)
          </span>
        </div>

        {/* Etiquetas já selecionadas */}
        {selecionados.length > 0 && (
          <div className="flex flex-wrap gap-1.5 p-2 rounded-lg bg-sky-50 border border-sky-200">
            {selecionados
              .slice()
              .sort((a, b) => a.localeCompare(b, 'pt-BR'))
              .map((g) => (
                <span
                  key={g}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#0B2273] text-amber-300"
                >
                  {g}
                  <button
                    type="button"
                    onClick={() => setSelecionados(toggleGenero(selecionados, g))}
                    className="hover:text-white"
                    title="Remover gênero"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
          </div>
        )}

        {/* Lista clicável de gêneros */}
        <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto p-2 border border-slate-200 rounded-lg bg-slate-50">
          {opcoesGenerosAdmin.map((g) => {
            const ativo = selecionados.includes(g);
            return (
              <button
                type="button"
                key={g}
                onClick={() => setSelecionados(toggleGenero(selecionados, g))}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition ${
                  ativo
                    ? 'bg-[#0B2273] text-amber-300 border-[#0B2273]'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                }`}
              >
                {ativo ? '✓ ' : '+ '}
                {g}
              </button>
            );
          })}
        </div>

        {/* Campo para criar um novo gênero personalizado */}
        <div className="flex gap-1.5">
          <input
            type="text"
            value={valorCustom}
            onChange={(e) => setValorCustom(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                adicionarGeneroPersonalizado(
                  selecionados,
                  valorCustom,
                  setSelecionados,
                  setValorCustom
                );
              }
            }}
            placeholder="Outro gênero? Digite e clique em Adicionar..."
            className="flex-1 px-2.5 py-1.5 bg-white text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-lg text-xs"
          />
          <button
            type="button"
            onClick={() =>
              adicionarGeneroPersonalizado(
                selecionados,
                valorCustom,
                setSelecionados,
                setValorCustom
              )
            }
            className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-lg text-xs font-bold shrink-0"
          >
            Adicionar
          </button>
        </div>
      </div>
    );
  }

  // Renderiza o cartão de cada livro
  function renderCardLivro(livro: Livro) {
    const disponivel = livro.exemplares_disponiveis > 0;
    const jaPeguei = meusEmprestimos.some((e) => e.livro_id === livro.id);
    const generosLivro = extrairGenerosLivro(livro.categoria);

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

              {perfil?.is_admin && (
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => abrirModalEdicaoLivro(livro)}
                    title="Editar livro"
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-[#0B2273] transition"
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
              Editora: {livro.editora || 'Não informada'}
            </p>

            {/* Etiquetas de todos os gêneros do livro */}
            <div className="flex flex-wrap gap-1 mt-1.5">
              {generosLivro.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGeneroSelecionado(g)}
                  title={`Filtrar pelo gênero ${g}`}
                  className="text-[11px] px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium transition"
                >
                  {g}
                </button>
              ))}
            </div>

            <div className="mt-2">
              <span
                className={`inline-block text-xs px-2.5 py-0.5 rounded-full font-semibold ${
                  disponivel ? 'bg-sky-100 text-[#0B2273]' : 'bg-amber-100 text-amber-800'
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
              className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold transition ${
                disponivel
                  ? 'bg-[#0B2273] hover:bg-[#081957] text-amber-300'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              {disponivel ? 'Pegar Emprestado' : 'Indisponível'}
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-16 bg-slate-50 text-slate-900">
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
                {perfil ? `${perfil.nome_guerra} • ${perfil.turma_subunidade}` : 'Membro'}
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
            className={`py-2 rounded-lg transition ${
              aba === 'ativos'
                ? 'bg-[#0B2273] text-amber-300 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Emprestados ({emprestimos.length})
          </button>
        </div>

        {/* ABA 1: CATÁLOGO EM ORDEM ALFABÉTICA E FILTRO POR GÊNERO */}
        {aba === 'catalogo' && (
          <div className="mt-4 space-y-4">
            {/* Barra de Busca */}
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input
                type="text"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Buscar por título, autor, editora ou gênero..."
                className="w-full pl-9 pr-8 py-2 bg-white text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#0B2273]"
              />
              {busca && (
                <button
                  onClick={() => setBusca('')}
                  title="Limpar busca"
                  className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Filtro Rápido por Gênero (Ordem Alfabética) */}
            {generosDisponiveis.length > 0 && (
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                  <Tag className="w-3.5 h-3.5 text-[#0B2273]" />
                  <span>Filtrar por gênero:</span>
                </div>
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5">
                  <button
                    onClick={() => setGeneroSelecionado('Todos')}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition ${
                      generoAtivo === 'Todos'
                        ? 'bg-[#0B2273] text-amber-300 border-[#0B2273] shadow-sm'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    Todos ({livros.length})
                  </button>

                  {generosDisponiveis.map((genero) => {
                    const qtdGenero = livros.filter((l) =>
                      extrairGenerosLivro(l.categoria).includes(genero)
                    ).length;

                    return (
                      <button
                        key={genero}
                        onClick={() => setGeneroSelecionado(genero)}
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition ${
                          generoAtivo === genero
                            ? 'bg-[#0B2273] text-amber-300 border-[#0B2273] shadow-sm'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                        }`}
                      >
                        {genero} ({qtdGenero})
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Listagem do Acervo: lista única de A-Z em "Todos" (sem duplicar livros) ou filtrada por gênero */}
            {livrosFiltrados.length === 0 ? (
              <div className="text-center py-10 bg-white rounded-xl border border-slate-200 space-y-2">
                <p className="text-sm font-medium text-slate-600">
                  Nenhum livro encontrado com esse filtro.
                </p>
                {(busca || generoAtivo !== 'Todos') && (
                  <button
                    onClick={() => {
                      setBusca('');
                      setGeneroSelecionado('Todos');
                    }}
                    className="text-xs font-bold text-[#0B2273] hover:underline"
                  >
                    Limpar filtros e mostrar todo o acervo
                  </button>
                )}
              </div>
            ) : (
              <section className="space-y-3">
                <div className="flex items-center justify-between border-b-2 border-[#0B2273]/15 pb-1.5">
                  <h3 className="text-sm font-extrabold text-[#0B2273] uppercase tracking-wide flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-amber-400 inline-block" />
                    {generoAtivo === 'Todos' ? 'Acervo Completo (A–Z)' : generoAtivo}
                  </h3>
                  <span className="text-xs font-semibold text-slate-500">
                    {livrosFiltrados.length}{' '}
                    {livrosFiltrados.length
