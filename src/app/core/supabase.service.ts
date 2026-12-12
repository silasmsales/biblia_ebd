import { Injectable } from '@angular/core';
import { createClient, RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';
import { environment } from '../../environments/environment';
import { Cupom, Estatisticas, ResgateResultado } from './models';

const ADMIN_HASH_KEY = 'adtag_admin_hash';

@Injectable({ providedIn: 'root' })
export class SupabaseService {
  private readonly client: SupabaseClient;
  private realtimeChannel: RealtimeChannel | null = null;

  constructor() {
    this.client = createClient(environment.supabaseUrl, environment.supabaseKey);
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

  async gerarLoteCupons(): Promise<{ ok: boolean; total: number }> {
    const hash = this.getAdminHash();
    if (!hash) throw new Error('UNAUTHORIZED');

    const { data, error } = await this.client.rpc('gerar_lote_cupons', {
      p_admin_hash: hash,
    });
    if (error) {
      if (error.message.includes('UNAUTHORIZED')) this.logoutAdmin();
      throw new Error(error.message);
    }
    await this.broadcastUpdate();
    return data as { ok: boolean; total: number };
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

  async resgatarCupom(
    identificador: string,
    permitirPosterior = false,
  ): Promise<ResgateResultado> {
    const hash = this.getAdminHash();
    if (!hash) throw new Error('UNAUTHORIZED');

    const { data, error } = await this.client.rpc('resgatar_cupom', {
      p_identificador: identificador,
      p_admin_hash: hash,
      p_permitir_posterior: permitirPosterior,
    });
    if (error) {
      if (error.message.includes('UNAUTHORIZED')) this.logoutAdmin();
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
    if (!hash) throw new Error('UNAUTHORIZED');

    const { data, error } = await this.client.rpc('obter_estatisticas', {
      p_admin_hash: hash,
    });
    if (error) {
      if (error.message.includes('UNAUTHORIZED')) this.logoutAdmin();
      throw new Error(error.message);
    }
    return data as Estatisticas;
  }

  async listarCupons(
    filtro: 'todos' | 'entrega' | 'posterior' | 'resgatado' | 'pendente' = 'todos',
  ): Promise<Cupom[]> {
    const hash = this.getAdminHash();
    if (!hash) throw new Error('UNAUTHORIZED');

    const { data, error } = await this.client.rpc('listar_cupons', {
      p_admin_hash: hash,
      p_filtro: filtro,
    });
    if (error) {
      if (error.message.includes('UNAUTHORIZED')) this.logoutAdmin();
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
      // Painel possui atualização periódica de fallback.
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
