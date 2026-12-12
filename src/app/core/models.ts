export type CupomTipo = 'entrega' | 'posterior';
export type CupomStatus = 'emitido' | 'resgatado';

export interface Cupom {
  id?: string;
  sequencial: number;
  codigo: string;
  tipo: CupomTipo;
  status: CupomStatus;
  criado_em?: string;
  resgatado_em?: string | null;
}

export interface ResgateResultado {
  ok: boolean;
  motivo: 'resgatado' | 'ja_resgatado' | 'lote_posterior' | 'nao_encontrado';
  cupom?: Cupom;
}

export interface Estatisticas {
  total_gerados: number;
  total_entrega_lote: number;
  total_resgatados_dia: number;
  total_posterior_lote: number;
  total_resgatados_posterior: number;
  atualizado_em: string;
}
