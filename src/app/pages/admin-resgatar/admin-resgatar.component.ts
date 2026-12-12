import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Html5Qrcode } from 'html5-qrcode';
import { Estatisticas, ResgateResultado } from '../../core/models';
import { SupabaseService } from '../../core/supabase.service';

@Component({
  selector: 'app-admin-resgatar',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <main class="page-shell">
      <div class="container">
        <nav class="admin-nav">
          <a class="nav-tab active" routerLink="/admin/resgatar">Entregar</a>
          <a class="nav-tab" routerLink="/admin/painel">Painel ao Vivo</a>
          <button class="nav-logout" type="button" (click)="sair()">Sair</button>
        </nav>

        @if (stats(); as s) {
          <div class="mini-stats">
            <div>
              <span>Entregues</span>
              <strong>{{ s.total_resgatados }} / 600</strong>
            </div>
            <div>
              <span>Emitidos</span>
              <strong>{{ s.total_emitidos }}</strong>
            </div>
            <div>
              <span>Espera</span>
              <strong>{{ s.total_lista_espera }}</strong>
            </div>
          </div>
        }

        <section class="card scanner-card">
          <div class="scanner-header">
            <h2>Leitor de QR Code</h2>
            <button
              class="btn btn-outline btn-sm"
              type="button"
              (click)="cameraAtiva() ? pararCamera() : iniciarCamera()"
            >
              {{ cameraAtiva() ? 'Pausar Câmera' : 'Abrir Câmera' }}
            </button>
          </div>

          <div id="qr-reader" class="qr-reader-box" [class.hidden]="!cameraAtiva()"></div>

          @if (cameraErro()) {
            <p class="cam-error">{{ cameraErro() }}</p>
          }

          <div class="divider"><span>ou digite o número sequencial</span></div>

          <form class="manual-form" (ngSubmit)="resgatarManual()">
            <input
              type="text"
              inputmode="numeric"
              [(ngModel)]="sequencialInput"
              name="sequencialInput"
              placeholder="Ex: 42"
              autocomplete="off"
            />
            <button class="btn btn-accent" type="submit" [disabled]="processando()">
              {{ processando() ? '...' : 'Resgatar' }}
            </button>
          </form>
        </section>
      </div>

      @if (resultado(); as res) {
        <div
          class="result-overlay"
          [class.res-success]="res.motivo === 'resgatado'"
          [class.res-warning]="res.motivo === 'lista_espera'"
          [class.res-danger]="res.motivo === 'ja_resgatado' || res.motivo === 'nao_encontrado'"
        >
          <div class="result-card">
            @if (res.motivo === 'resgatado' && res.cupom) {
              <div class="res-icon">✅</div>
              <h2>ENTREGAR BÍBLIA</h2>
              <div class="res-seq">#{{ formatSeq(res.cupom.sequencial) }}</div>
              <p class="res-name">{{ res.cupom.nome }}</p>
              <p class="res-sub">{{ res.cupom.congregacao }}</p>
            } @else if (res.motivo === 'ja_resgatado' && res.cupom) {
              <div class="res-icon">❌</div>
              <h2>JÁ RESGATADO</h2>
              <div class="res-seq">#{{ formatSeq(res.cupom.sequencial) }}</div>
              <p class="res-name">{{ res.cupom.nome }}</p>
              <p class="res-sub">
                Entregue às {{ formatHora(res.cupom.resgatado_em) }}
              </p>
            } @else if (res.motivo === 'lista_espera' && res.cupom) {
              <div class="res-icon">📋</div>
              <h2>LISTA DE ESPERA</h2>
              <div class="res-seq">#{{ formatSeq(res.cupom.sequencial) }}</div>
              <p class="res-name">{{ res.cupom.nome }}</p>
              <p class="res-sub">
                Cupom fora do lote imediato de 600. Aguardar entrega posterior.
              </p>
            } @else {
              <div class="res-icon">⚠️</div>
              <h2>NÃO ENCONTRADO</h2>
              <p class="res-sub">Verifique o número ou QR Code e tente novamente.</p>
            }

            <button class="btn btn-next" type="button" (click)="proximo()">
              Próximo
            </button>
          </div>
        </div>
      }
    </main>
  `,
  styles: [
    `
      .admin-nav {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 12px;
      }
      .nav-tab {
        flex: 1;
        text-align: center;
        padding: 10px 12px;
        border-radius: 10px;
        background: #e2e8f0;
        color: var(--text);
        font-weight: 700;
        font-size: 14px;
        text-decoration: none;
      }
      .nav-tab.active {
        background: var(--primary);
        color: #ffffff;
      }
      .nav-logout {
        min-height: 40px;
        padding: 0 12px;
        border-radius: 10px;
        border: 1px solid var(--border);
        background: #ffffff;
        color: var(--danger);
        font-weight: 700;
        font-size: 13px;
        cursor: pointer;
      }
      .mini-stats {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 8px;
        margin-bottom: 12px;
      }
      .mini-stats > div {
        background: #ffffff;
        border: 1px solid var(--border);
        border-radius: 12px;
        padding: 10px 8px;
        text-align: center;
      }
      .mini-stats span {
        display: block;
        font-size: 11px;
        color: var(--muted);
        font-weight: 700;
        text-transform: uppercase;
      }
      .mini-stats strong {
        display: block;
        font-size: 17px;
        margin-top: 2px;
      }
      .scanner-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 12px;
      }
      .scanner-header h2 {
        margin: 0;
        font-size: 17px;
      }
      .qr-reader-box {
        width: 100%;
        border-radius: 12px;
        overflow: hidden;
        background: #0f172a;
      }
      .qr-reader-box.hidden {
        display: none;
      }
      .cam-error {
        margin: 10px 0 0;
        font-size: 13px;
        color: var(--danger);
        font-weight: 600;
      }
      .divider {
        display: flex;
        align-items: center;
        text-align: center;
        margin: 16px 0 12px;
        color: var(--muted);
        font-size: 12px;
        font-weight: 700;
        text-transform: uppercase;
      }
      .divider::before,
      .divider::after {
        content: '';
        flex: 1;
        border-bottom: 1px solid var(--border);
      }
      .divider span {
        padding: 0 10px;
      }
      .manual-form {
        display: grid;
        grid-template-columns: 1fr auto;
        gap: 8px;
      }
      .manual-form input {
        min-height: 52px;
        padding: 0 14px;
        border-radius: 12px;
        border: 1.5px solid var(--border);
        background: #f8fafc;
        font-size: 20px;
        font-weight: 800;
        text-align: center;
      }
      .manual-form .btn {
        width: auto;
        min-width: 120px;
      }
      .result-overlay {
        position: fixed;
        inset: 0;
        z-index: 50;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;
        color: #ffffff;
      }
      .res-success {
        background: rgba(22, 163, 74, 0.96);
      }
      .res-warning {
        background: rgba(217, 119, 6, 0.96);
      }
      .res-danger {
        background: rgba(220, 38, 38, 0.96);
      }
      .result-card {
        width: 100%;
        max-width: 420px;
        text-align: center;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 10px;
      }
      .res-icon {
        font-size: 56px;
      }
      .result-card h2 {
        margin: 0;
        font-size: 26px;
        font-weight: 900;
      }
      .res-seq {
        font-size: 54px;
        font-weight: 900;
        line-height: 1;
        background: rgba(255, 255, 255, 0.18);
        padding: 8px 20px;
        border-radius: 14px;
      }
      .res-name {
        margin: 4px 0 0;
        font-size: 22px;
        font-weight: 800;
      }
      .res-sub {
        margin: 0;
        font-size: 16px;
        opacity: 0.95;
      }
      .btn-next {
        margin-top: 16px;
        width: 100%;
        min-height: 56px;
        background: #ffffff;
        color: #0f172a;
        font-size: 18px;
        font-weight: 800;
      }
    `,
  ],
})
export class AdminResgatarComponent implements OnInit, OnDestroy {
  private readonly supabase = inject(SupabaseService);
  private readonly router = inject(Router);

  sequencialInput = '';
  cameraAtiva = signal(false);
  cameraErro = signal('');
  processando = signal(false);
  resultado = signal<ResgateResultado | null>(null);
  stats = signal<Estatisticas | null>(null);

  private scanner: Html5Qrcode | null = null;
  private unsubRealtime: (() => void) | null = null;
  private pollTimer: ReturnType<typeof setInterval> | null = null;
  private scanningLocked = false;

  async ngOnInit(): Promise<void> {
    await this.carregarStats();
    this.unsubRealtime = this.supabase.subscribeUpdates(() => {
      void this.carregarStats();
    });
    this.pollTimer = setInterval(() => {
      void this.carregarStats();
    }, 6000);
    await this.iniciarCamera();
  }

  async ngOnDestroy(): Promise<void> {
    this.unsubRealtime?.();
    if (this.pollTimer) clearInterval(this.pollTimer);
    await this.pararCamera();
  }

  async carregarStats(): Promise<void> {
    try {
      this.stats.set(await this.supabase.obterEstatisticas());
    } catch {
      if (!this.supabase.isAdminLoggedIn()) {
        await this.router.navigate(['/admin/login']);
      }
    }
  }

  async iniciarCamera(): Promise<void> {
    this.cameraErro.set('');
    if (this.cameraAtiva()) return;

    try {
      this.scanner = new Html5Qrcode('qr-reader');
      this.cameraAtiva.set(true);
      await this.scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        (decodedText) => {
          if (this.scanningLocked || this.processando()) return;
          this.scanningLocked = true;
          void this.processarIdentificador(decodedText);
        },
        () => {
          // Ignora frames sem QR Code
        },
      );
    } catch {
      this.cameraAtiva.set(false);
      this.cameraErro.set(
        'Não foi possível abrir a câmera. Use o campo numérico abaixo ou verifique a permissão.',
      );
    }
  }

  async pararCamera(): Promise<void> {
    if (this.scanner) {
      try {
        if (this.scanner.isScanning) {
          await this.scanner.stop();
        }
        this.scanner.clear();
      } catch {
        // Ignora erro ao encerrar câmera
      }
      this.scanner = null;
    }
    this.cameraAtiva.set(false);
  }

  async resgatarManual(): Promise<void> {
    const val = this.sequencialInput.trim();
    if (!val || this.processando()) return;
    await this.processarIdentificador(val);
    this.sequencialInput = '';
  }

  private async processarIdentificador(identificador: string): Promise<void> {
    this.processando.set(true);
    try {
      const res = await this.supabase.resgatarCupom(identificador);
      this.resultado.set(res);
      if (navigator.vibrate) {
        navigator.vibrate(res.ok ? 80 : [100, 60, 100]);
      }
      await this.carregarStats();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('UNAUTHORIZED')) {
        await this.router.navigate(['/admin/login']);
      }
    } finally {
      this.processando.set(false);
    }
  }

  proximo(): void {
    this.resultado.set(null);
    this.scanningLocked = false;
  }

  formatSeq(seq: number): string {
    return String(seq).padStart(3, '0');
  }

  formatHora(iso?: string | null): string {
    if (!iso) return '--:--';
    return new Date(iso).toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  async sair(): Promise<void> {
    await this.pararCamera();
    this.supabase.logoutAdmin();
    await this.router.navigate(['/admin/login']);
  }
}
