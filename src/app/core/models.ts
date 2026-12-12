export type CupomTipo = 'entrega' | 'lista_espera';
export type CupomStatus = 'emitido' | 'resgatado';

export interface Cupom {
  id?: string;
  sequencial: number;
  codigo: string;
  nome: string;
  telefone?: string;
  congregacao: string;
  tipo: CupomTipo;
  status: CupomStatus;
  emitido_em: string;
  resgatado_em?: string | null;
}

export interface ResgateResultado {
  ok: boolean;
  motivo: 'resgatado' | 'ja_resgatado' | 'lista_espera' | 'nao_encontrado';
  cupom?: Cupom;
}

export interface Estatisticas {
  total_emitidos: number;
  total_entrega_lote: number;
  total_resgatados: number;
  total_lista_espera: number;
  atualizado_em: string;
}
