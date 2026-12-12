import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import QRCode from 'qrcode';
import { Cupom } from '../../core/models';
import { SupabaseService } from '../../core/supabase.service';

interface CupomImprimivel extends Cupom {
  qrUrl: string;
}

@Component({
  selector: 'app-admin-imprimir',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <main class="page-shell print-root">
      <div class="container-wide no-print">
        <nav class="admin-nav">
          <a class="nav-tab" routerLink="/admin/resgatar">Entregar</a>
          <a class="nav-tab" routerLink="/admin/painel">Painel</a>
          <a class="nav-tab active" routerLink="/admin/imprimir">Imprimir A4</a>
          <button class="nav-logout" type="button" (click)="sair()">Sair</button>
        </nav>

        <section class="card controls-card">
          <div class="controls-top">
            <div>
              <h2>Impressão de Cupons (A4)</h2>
              <p class="sub">
                24 cupons por folha (4×6) • {{ totalNoBanco() }} cupons gerados no banco
              </p>
            </div>

            @if (totalNoBanco() < 1000) {
              <button
                class="btn btn-accent btn-sm"
                type="button"
                [disabled]="gerando()"
                (click)="gerarLote()"
              >
                {{ gerando() ? 'Gerando 1.000...' : 'Gerar 1.000 Cupons' }}
              </button>
            }
          </div>

          <div class="controls-bar">
            <div class="filters">
              <button
                type="button"
                class="chip"
                [class.active]="faixa() === 'entrega'"
                (click)="faixa.set('entrega')"
              >
                1–600 (No Dia)
              </button>
              <button
                type="button"
                class="chip"
                [class.active]="faixa() === 'posterior'"
                (click)="faixa.set('posterior')"
              >
                601–1000 (Posterior)
              </button>
              <button
                type="button"
                class="chip"
                [class.active]="faixa() === 'todos'"
                (click)="faixa.set('todos')"
              >
                Todos (1–1000)
              </button>
            </div>

            <button
              class="btn btn-primary btn-sm print-btn"
              type="button"
              [disabled]="preparandoQr() || paginas().length === 0"
              (click)="imprimir()"
            >
              Imprimir ({{ paginas().length }} {{ paginas().length === 1 ? 'folha' : 'folhas' }})
            </button>
          </div>

          @if (preparandoQr()) {
            <p class="loading-info">
              Gerando QR Codes para impressão... {{ progressoQr() }}%
            </p>
          }
        </section>
      </div>

      <div class="sheets-container">
        @for (pagina of paginas(); track $index) {
          <section class="a4-sheet">
            @for (c of pagina; track c.sequencial) {
              <article class="coupon-tile" [class.tile-posterior]="c.tipo === 'posterior'">
                <div class="tile-top">
                  <span class="tile-brand">ADTAg • EBD</span>
                  <span class="tile-tag">
                    {{ c.tipo === 'entrega' ? 'HOJE' : 'POSTERIOR' }}
                  </span>
                </div>

                <div class="tile-seq">#{{ formatSeq(c.sequencial) }}</div>

                @if (c.qrUrl) {
                  <img class="tile-qr" [src]="c.qrUrl" [alt]="'QR #' + c.sequencial" />
                }

                <div class="tile-code">{{ c.codigo }}</div>
              </article>
            }
          </section>
        }
      </div>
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
        padding: 10px 8px;
        border-radius: 10px;
        background: #e2e8f0;
        color: var(--text);
        font-weight: 700;
        font-size: 13px;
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
      .controls-card {
        margin-bottom: 16px;
      }
      .controls-top {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        margin-bottom: 12px;
      }
      .controls-top h2 {
        margin: 0;
        font-size: 18px;
      }
      .sub {
        margin: 4px 0 0;
        font-size: 13px;
        color: var(--muted);
      }
      .controls-bar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
      }
      .filters {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      .chip {
        min-height: 36px;
        padding: 0 12px;
        border-radius: 999px;
        border: 1px solid var(--border);
        background: #f8fafc;
        font-size: 13px;
        font-weight: 700;
        cursor: pointer;
      }
      .chip.active {
        background: var(--primary);
        color: #ffffff;
        border-color: var(--primary);
      }
      .print-btn {
        width: auto;
      }
      .loading-info {
        margin: 10px 0 0;
        font-size: 13px;
        font-weight: 700;
        color: var(--accent);
      }
      .sheets-container {
        width: 100%;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 16px;
      }
      .a4-sheet {
        width: 210mm;
        max-width: 100%;
        background: #ffffff;
        padding: 6mm;
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        grid-template-rows: repeat(6, 1fr);
        border: 1px solid var(--border);
        box-shadow: 0 4px 16px rgba(15, 23, 42, 0.08);
      }
      .coupon-tile {
        border: 1px dashed #94a3b8;
        padding: 4px 6px;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: space-between;
        text-align: center;
        min-height: 43mm;
        background: #ffffff;
      }
      .tile-posterior {
        background: #fffbeb;
      }
      .tile-top {
        width: 100%;
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-size: 9px;
        font-weight: 800;
      }
      .tile-brand {
        color: #475569;
      }
      .tile-tag {
        padding: 1px 5px;
        border-radius: 4px;
        background: #e2e8f0;
        color: #0f172a;
      }
      .tile-posterior .tile-tag {
        background: #fef3c7;
        color: #92400e;
      }
      .tile-seq {
        font-size: 18px;
        font-weight: 900;
        line-height: 1.05;
        color: #0f172a;
      }
      .tile-qr {
        width: 22mm;
        height: 22mm;
        display: block;
      }
      .tile-code {
        font-family: monospace;
        font-size: 10px;
        font-weight: 700;
        letter-spacing: 0.06em;
        color: #334155;
      }

      @media print {
        @page {
          size: A4 portrait;
          margin: 5mm;
        }
        .no-print {
          display: none !important;
        }
        .print-root {
          padding: 0 !important;
          background: #ffffff !important;
        }
        .sheets-container {
          gap: 0;
        }
        .a4-sheet {
          width: 200mm;
          height: 285mm;
          padding: 0;
          border: none;
          box-shadow: none;
          page-break-after: always;
          break-after: page;
        }
        .a4-sheet:last-child {
          page-break-after: auto;
          break-after: auto;
        }
        .coupon-tile {
          min-height: 0;
          height: 100%;
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }
      }
    `,
  ],
})
export class AdminImprimirComponent implements OnInit {
  private readonly supabase = inject(SupabaseService);
  private readonly router = inject(Router);

  cupons = signal<CupomImprimivel[]>([]);
  faixa = signal<'entrega' | 'posterior' | 'todos'>('entrega');
  gerando = signal(false);
  preparandoQr = signal(false);
  progressoQr = signal(0);

  totalNoBanco = computed(() => this.cupons().length);

  paginas = computed(() => {
    const f = this.faixa();
    const filtrados = this.cupons().filter((c) => (f === 'todos' ? true : c.tipo === f));
    const chunks: CupomImprimivel[][] = [];
    for (let i = 0; i < filtrados.length; i += 24) {
      chunks.push(filtrados.slice(i, i + 24));
    }
    return chunks;
  });

  async ngOnInit(): Promise<void> {
    await this.carregarCupons();
  }

  async carregarCupons(): Promise<void> {
    try {
      const lista = await this.supabase.listarCupons('todos');
      if (lista.length === 0) {
        this.cupons.set([]);
        return;
      }

      this.preparandoQr.set(true);
      this.progressoQr.set(0);

      const resultado: CupomImprimivel[] = [];
      const batchSize = 50;
      for (let i = 0; i < lista.length; i += batchSize) {
        const batch = lista.slice(i, i + batchSize);
        const qrs = await Promise.all(
          batch.map((c) =>
            QRCode.toDataURL(c.codigo, {
              width: 180,
              margin: 0,
              color: { dark: '#0f172a', light: '#ffffff' },
            }),
          ),
        );
        batch.forEach((c, idx) => {
          resultado.push({ ...c, qrUrl: qrs[idx] });
        });
        this.progressoQr.set(Math.round(((i + batch.length) / lista.length) * 100));
      }

      this.cupons.set(resultado);
    } catch {
      if (!this.supabase.isAdminLoggedIn()) {
        await this.router.navigate(['/admin/login']);
      }
    } finally {
      this.preparandoQr.set(false);
    }
  }

  async gerarLote(): Promise<void> {
    this.gerando.set(true);
    try {
      await this.supabase.gerarLoteCupons();
      await this.carregarCupons();
    } catch {
      if (!this.supabase.isAdminLoggedIn()) {
        await this.router.navigate(['/admin/login']);
      }
    } finally {
      this.gerando.set(false);
    }
  }

  formatSeq(seq: number): string {
    return String(seq).padStart(4, '0');
  }

  imprimir(): void {
    window.print();
  }

  async sair(): Promise<void> {
    this.supabase.logoutAdmin();
    await this.router.navigate(['/admin/login']);
  }
}
