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

  async function handleEnviarCadastro(
