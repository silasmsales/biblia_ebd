import { Injectable } from '@angular/core';
import { createClient, RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';
import { environment } from '../../environments/environment';
import { Cupom, Estatisticas, ResgateResultado } from './models';

const ADMIN_HASH_KEY = 'adtag_admin_hash';
const LOCAL_COUPON_KEY = 'adtag_meu_cupom_codigo';

@Injectable({ providedIn: 'root' })
export class SupabaseService {
  private readonly client: SupabaseClient;
  private realtimeChannel: RealtimeChannel | null = null;

  constructor() {
    this.client = createClient(environment.supabaseUrl, environment.supabaseKey);
  }

  getLocalCouponCode(): string | null {
    return localStorage.getItem(LOCAL_COUPON_KEY);
  }

  saveLocalCouponCode(codigo: string): void {
    localStorage.setItem(LOCAL_COUPON_KEY, codigo);
  }

  getAdminHash(): string | null {
    return sessionStorage.getItem(ADMIN_HASH_KEY);
  }

  isAdminLoggedIn(): boolean {
    return !!this.getAdminHash();
  }

  logoutAdmin(): void {
    sessionStorage.removeItem(ADMIN_HASH_KEY);
  }

  async sha256(text: string): Promise<string> {
    const data = new TextEncoder().encode(text);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }

  async loginAdmin(senha: string): Promise<boolean> {
    const hash = await this.sha256(senha.trim());
    const { data, error } = await this.client.rpc('validar_admin_hash', {
      p_hash: hash,
    });
    if (error) {
      throw new Error(error.message);
    }
    if (data === true) {
      sessionStorage.setItem(ADMIN_HASH_KEY, hash);
      return true;
    }
    return false;
  }

  async emitirCupom(nome: string, telefone: string, congregacao: string): Promise<Cupom> {
    const { data, error } = await this.client.rpc('emitir_cupom', {
      p_nome: nome,
      p_telefone: telefone,
      p_congregacao: congregacao,
    });
    if (error) {
      throw new Error(error.message);
    }
    const cupom = data as Cupom;
    this.saveLocalCouponCode(cupom.codigo);
    await this.broadcastUpdate();
    return cupom;
  }

  async obterCupomPublico(codigo: string): Promise<Cupom | null> {
    const { data, error } = await this.client.rpc('obter_cupom_publico', {
      p_codigo: codigo,
    });
    if (error) {
      throw new Error(error.message);
    }
    return (data as Cupom | null) ?? null;
  }

  async resgatarCupom(identificador: string): Promise<ResgateResultado> {
    const hash = this.getAdminHash();
    if (!hash) {
      throw new Error('UNAUTHORIZED');
    }
    const { data, error } = await this.client.rpc('resgatar_cupom', {
      p_identificador: identificador,
      p_admin_hash: hash,
    });
    if (error) {
      if (error.message.includes('UNAUTHORIZED')) {
        this.logoutAdmin();
      }
      throw new Error(error.message);
    }
    const resultado = data as ResgateResultado;
    if (resultado.ok) {
      await this.broadcastUpdate();
    }
    return resultado;
  }

  async obterEstatisticas(): Promise<Estatisticas> {
    const hash = this.getAdminHash();
    if (!hash) {
      throw new Error('UNAUTHORIZED');
    }
    const { data, error } = await this.client.rpc('obter_estatisticas', {
      p_admin_hash: hash,
    });
    if (error) {
      if (error.message.includes('UNAUTHORIZED')) {
        this.logoutAdmin();
      }
      throw new Error(error.message);
    }
    return data as Estatisticas;
  }

  async listarCupons(
    filtro: 'todos' | 'entrega' | 'resgatado' | 'pendente' | 'lista_espera' = 'todos',
  ): Promise<Cupom[]> {
    const hash = this.getAdminHash();
    if (!hash) {
      throw new Error('UNAUTHORIZED');
    }
    const { data, error } = await this.client.rpc('listar_cupons', {
      p_admin_hash: hash,
      p_filtro: filtro,
    });
    if (error) {
      if (error.message.includes('UNAUTHORIZED')) {
        this.logoutAdmin();
      }
      throw new Error(error.message);
    }
    return (data as Cupom[]) ?? [];
  }

  private async broadcastUpdate(): Promise<void> {
    try {
      const ch = this.realtimeChannel ?? this.client.channel('cupons-realtime');
      await ch.send({
        type: 'broadcast',
        event: 'cupom-atualizado',
        payload: { ts: Date.now() },
      });
    } catch {
      // Falha silenciosa no broadcast; o painel também possui atualização periódica.
    }
  }

  subscribeUpdates(onUpdate: () => void): () => void {
    this.realtimeChannel = this.client
      .channel('cupons-realtime')
      .on('broadcast', { event: 'cupom-atualizado' }, () => onUpdate())
      .subscribe();

    return () => {
      if (this.realtimeChannel) {
        this.client.removeChannel(this.realtimeChannel);
        this.realtimeChannel = null;
      }
    };
  }
}
