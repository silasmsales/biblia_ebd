import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import QRCode from 'qrcode';
import { Cupom } from '../../core/models';
import { SupabaseService } from '../../core/supabase.service';

@Component({
  selector: 'app-cupom',
  standalone: true,
  imports: [CommonModule],
  template: `
    <main class="page-shell">
      <div class="container">
        <header class="brand-header">
          <span class="brand-badge">ADTAg • EBD</span>
          <h1>Seu Cupom</h1>
        </header>

        @if (loading()) {
          <section class="card center-box">
            <p>Carregando seu cupom...</p>
          </section>
        } @else if (naoEncontrado()) {
          <section class="card center-box">
            <p class="error-text">Cupom não encontrado.</p>
          </section>
        } @else if (cupom(); as c) {
          <section class="card coupon-card" [class.waitlist]="c.tipo === 'lista_espera'">
            @if (c.status === 'resgatado') {
              <div class="status-pill delivered">✅ Bíblia Entregue</div>
            } @else if (c.tipo === 'lista_espera') {
              <div class="status-pill waitlist-pill">📋 Lista de Espera</div>
            } @else {
              <div class="status-pill ready">🎟️ Cupom Válido para Retirada</div>
            }

            <div class="seq-box">
              <span class="seq-label">Sequencial</span>
              <strong class="seq-number">#{{ formatSeq(c.sequencial) }}</strong>
            </div>

            <div class="person-info">
              <p class="person-name">{{ c.nome }}</p>
              <p class="person-cong">{{ c.congregacao }}</p>
            </div>

            @if (qrDataUrl()) {
              <div class="qr-wrap">
                <img [src]="qrDataUrl()" alt="QR Code do cupom" />
              </div>
            }

            @if (c.tipo === 'lista_espera') {
              <div class="notice notice-warning">
                Os 600 exemplares do evento já foram reservados. Você está na
                <strong>Lista de Espera</strong> e nossa equipe entrará em contato pelo
                telefone cadastrado para a entrega posterior.
              </div>
            } @else if (c.status === 'resgatado') {
              <div class="notice notice-success">
                Este cupom já foi resgatado.
              </div>
            } @else {
              <div class="notice notice-info">
                Apresente este QR Code (ou o número <strong>#{{ formatSeq(c.sequencial) }}</strong>)
                após a EBD para retirar sua Bíblia.
              </div>
            }

            <button class="btn btn-primary" type="button" (click)="baixarImagem()">
              Salvar Cupom na Galeria
            </button>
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
      .person-info {
        width: 100%;
        padding: 12px;
        border-radius: 12px;
        background: #f8fafc;
        border: 1px solid var(--border);
      }
      .person-name {
        margin: 0;
        font-size: 19px;
        font-weight: 800;
      }
      .person-cong {
        margin: 4px 0 0;
        font-size: 14px;
        color: var(--muted);
      }
      .qr-wrap {
        padding: 12px;
        background: #ffffff;
        border: 1.5px solid var(--border);
        border-radius: 16px;
      }
      .qr-wrap img {
        display: block;
        width: 220px;
        height: 220px;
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
        this.supabase.saveLocalCouponCode(data.codigo);
        const qr = await QRCode.toDataURL(data.codigo, {
          width: 440,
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
    return String(seq).padStart(3, '0');
  }

  async baixarImagem(): Promise<void> {
    const c = this.cupom();
    const qrSrc = this.qrDataUrl();
    if (!c || !qrSrc) return;

    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 820;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, canvas.width, 120);

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('ADTAg • EBD', 320, 50);
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(
      c.tipo === 'lista_espera' ? 'CUPOM — LISTA DE ESPERA' : 'CUPOM DA BÍBLIA',
      320,
      92,
    );

    ctx.fillStyle = '#475569';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('SEQUENCIAL', 320, 175);

    ctx.fillStyle = '#0f172a';
    ctx.font = '900 72px sans-serif';
    ctx.fillText(`#${this.formatSeq(c.sequencial)}`, 320, 245);

    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(c.nome, 320, 305, 580);

    ctx.fillStyle = '#475569';
    ctx.font = '22px sans-serif';
    ctx.fillText(c.congregacao, 320, 340, 580);

    const img = new Image();
    img.src = qrSrc;
    await new Promise<void>((resolve) => {
      img.onload = () => resolve();
    });
    ctx.drawImage(img, 140, 375, 360, 360);

    ctx.fillStyle = '#64748b';
    ctx.font = '18px sans-serif';
    ctx.fillText(
      c.tipo === 'lista_espera'
        ? 'Lista de espera — entraremos em contato para entrega'
        : 'Apresente este cupom após a EBD',
      320,
      780,
    );

    const link = document.createElement('a');
    link.download = `cupom-ebd-${this.formatSeq(c.sequencial)}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  }
}
