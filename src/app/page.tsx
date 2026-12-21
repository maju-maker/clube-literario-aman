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

  // Estados de Login + Solicitação de Inscrição / Renovação
  const [modoAcesso, setModoAcesso] = useState<'login' | 'novo' | 'renovacao'>('login');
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
  const [novaSenhaCadete, setNova
