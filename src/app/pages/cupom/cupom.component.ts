import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import QRCode from 'qrcode';
import { Cupom } from '../../core/models';
import { SupabaseService } from '../../core/supabase.service';

@Component({
  selector: 'app-cupom',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <main class="page-shell">
      <div class="container">
        <header class="brand-header">
          <span class="brand-badge">ADTAg • EBD</span>
          <h1>Status do Cupom</h1>
        </header>

        @if (loading()) {
          <section class="card center-box">
            <p>Carregando cupom...</p>
          </section>
        } @else if (naoEncontrado()) {
          <section class="card center-box">
            <p class="error-text">Cupom não encontrado.</p>
            <a class="btn btn-outline btn-sm" routerLink="/">Voltar</a>
          </section>
        } @else if (cupom(); as c) {
          <section class="card coupon-card" [class.waitlist]="c.tipo === 'posterior'">
            @if (c.status === 'resgatado') {
              <div class="status-pill delivered">✅ Bíblia Entregue</div>
            } @else if (c.tipo === 'posterior') {
              <div class="status-pill waitlist-pill">📋 Retirada Posterior</div>
            } @else {
              <div class="status-pill ready">🎟️ Válido para Retirada Hoje</div>
            }

            <div class="seq-box">
              <span class="seq-label">Sequencial</span>
              <strong class="seq-number">#{{ formatSeq(c.sequencial) }}</strong>
              <span class="code-text">Código: {{ c.codigo }}</span>
            </div>

            @if (qrDataUrl()) {
              <div class="qr-wrap">
                <img [src]="qrDataUrl()" alt="QR Code do cupom" />
              </div>
            }

            @if (c.tipo === 'posterior' && c.status !== 'resgatado') {
              <div class="notice notice-warning">
                Este cupom pertence ao lote de <strong>Retirada Posterior</strong>. Guarde-o
                para a próxima entrega de Bíblias.
              </div>
            } @else if (c.status === 'resgatado') {
              <div class="notice notice-success">
                Este cupom já foi resgatado.
              </div>
            } @else {
              <div class="notice notice-info">
                Apresente este cupom após a EBD para retirar sua Bíblia.
              </div>
            }
          </section>
        }
      </div>
    </main>
  `,
  styles: [
    `
      .center-box {
        text-align: center;
        padding: 32px 20px;
      }
      .error-text {
        color: var(--danger);
        font-weight: 700;
        margin-bottom: 14px;
      }
      .coupon-card {
        display: flex;
        flex-direction: column;
        align-items: center;
        text-align: center;
        gap: 16px;
      }
      .coupon-card.waitlist {
        border-color: #f59e0b;
      }
      .status-pill {
        font-size: 13px;
        font-weight: 800;
        padding: 6px 14px;
        border-radius: 999px;
      }
      .status-pill.ready {
        background: #dbeafe;
        color: #1d4ed8;
      }
      .status-pill.delivered {
        background: var(--success-bg);
        color: var(--success);
      }
      .status-pill.waitlist-pill {
        background: var(--warning-bg);
        color: #b45309;
      }
      .seq-box {
        display: flex;
        flex-direction: column;
        align-items: center;
      }
      .seq-label {
        font-size: 12px;
        text-transform: uppercase;
        letter-spacing: 0.08em;
        color: var(--muted);
        font-weight: 700;
      }
      .seq-number {
        font-size: 48px;
        line-height: 1.05;
        font-weight: 900;
        color: var(--primary);
      }
      .code-text {
        margin-top: 4px;
        font-family: monospace;
        font-size: 14px;
        color: var(--muted);
        font-weight: 700;
      }
      .qr-wrap {
        padding: 12px;
        background: #ffffff;
        border: 1.5px solid var(--border);
        border-radius: 16px;
      }
      .qr-wrap img {
        display: block;
        width: 210px;
        height: 210px;
      }
      .notice {
        width: 100%;
        padding: 12px 14px;
        border-radius: 12px;
        font-size: 13px;
        line-height: 1.45;
      }
      .notice-info {
        background: #f1f5f9;
        color: var(--text);
      }
      .notice-warning {
        background: var(--warning-bg);
        color: #92400e;
      }
      .notice-success {
        background: var(--success-bg);
        color: #166534;
        font-weight: 700;
      }
    `,
  ],
})
export class CupomComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly supabase = inject(SupabaseService);

  cupom = signal<Cupom | null>(null);
  qrDataUrl = signal<string>('');
  loading = signal(true);
  naoEncontrado = signal(false);

  async ngOnInit(): Promise<void> {
    const codigo = this.route.snapshot.paramMap.get('codigo') ?? '';
    if (!codigo) {
      this.naoEncontrado.set(true);
      this.loading.set(false);
      return;
    }

    try {
      const data = await this.supabase.obterCupomPublico(codigo);
      if (!data) {
        this.naoEncontrado.set(true);
      } else {
        this.cupom.set(data);
        const qr = await QRCode.toDataURL(data.codigo, {
          width: 400,
          margin: 1,
          color: { dark: '#0f172a', light: '#ffffff' },
        });
        this.qrDataUrl.set(qr);
      }
    } catch {
      this.naoEncontrado.set(true);
    } finally {
      this.loading.set(false);
    }
  }

  formatSeq(seq: number): string {
    return String(seq).padStart(4, '0');
  }
}
