import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Cupom, Estatisticas } from '../../core/models';
import { SupabaseService } from '../../core/supabase.service';

@Component({
  selector: 'app-admin-painel',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <main class="page-shell">
      <div class="container-wide">
        <nav class="admin-nav">
          <a class="nav-tab" routerLink="/admin/resgatar">Entregar</a>
          <a class="nav-tab active" routerLink="/admin/painel">Painel ao Vivo</a>
          <button class="nav-logout" type="button" (click)="sair()">Sair</button>
        </nav>

        @if (stats(); as s) {
          <section class="stats-grid">
            <div class="stat-card">
              <span class="stat-label">Emitidos até agora</span>
              <strong class="stat-value">{{ s.total_emitidos }}</strong>
              <span class="stat-sub">Atualizado às {{ formatHora(s.atualizado_em) }}</span>
            </div>
            <div class="stat-card">
              <span class="stat-label">Bíblias Entregues</span>
              <strong class="stat-value">{{ s.total_resgatados }} / 600</strong>
              <div class="progress-bar">
                <div
                  class="progress-fill"
                  [style.width.%]="Math.min(100, (s.total_resgatados / 600) * 100)"
                ></div>
              </div>
            </div>
            <div class="stat-card">
              <span class="stat-label">Lista de Espera (601+)</span>
              <strong class="stat-value warning">{{ s.total_lista_espera }}</strong>
              <span class="stat-sub">Para entrega posterior</span>
            </div>
          </section>
        }

        <section class="card list-card">
          <div class="toolbar">
            <div class="filters">
              <button
                type="button"
                class="chip"
                [class.active]="filtro() === 'todos'"
                (click)="mudarFiltro('todos')"
              >
                Todos
              </button>
              <button
                type="button"
                class="chip"
                [class.active]="filtro() === 'pendente'"
                (click)="mudarFiltro('pendente')"
              >
                Pendentes
              </button>
              <button
                type="button"
                class="chip"
                [class.active]="filtro() === 'resgatado'"
                (click)="mudarFiltro('resgatado')"
              >
                Entregues
              </button>
              <button
                type="button"
                class="chip"
                [class.active]="filtro() === 'lista_espera'"
                (click)="mudarFiltro('lista_espera')"
              >
                Lista de Espera
              </button>
            </div>

            <button class="btn btn-outline btn-sm" type="button" (click)="exportarCsv()">
              Exportar CSV
            </button>
          </div>

          <input
            class="search-input"
            type="search"
            [ngModel]="busca()"
            (ngModelChange)="busca.set($event)"
            placeholder="Buscar por nome, nº sequencial ou congregação..."
          />

          @if (carregando()) {
            <p class="empty-msg">Carregando...</p>
          } @else if (cuponsFiltrados().length === 0) {
            <p class="empty-msg">Nenhum cupom encontrado.</p>
          } @else {
            <div class="coupon-list">
              @for (c of cuponsFiltrados(); track c.codigo) {
                <div class="coupon-row">
                  <div class="row-left">
                    <span class="row-seq">#{{ formatSeq(c.sequencial) }}</span>
                    <div>
                      <div class="row-name">{{ c.nome }}</div>
                      <div class="row-meta">
                        {{ c.congregacao }}
                        @if (c.telefone) {
                          • {{ c.telefone }}
                        }
                      </div>
                    </div>
                  </div>
                  <div class="row-right">
                    @if (c.tipo === 'lista_espera') {
                      <span class="badge badge-wait">Espera</span>
                    } @else if (c.status === 'resgatado') {
                      <span class="badge badge-done">Entregue</span>
                    } @else {
                      <span class="badge badge-open">Pendente</span>
                    }
                  </div>
                </div>
              }
            </div>
          }
        </section>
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
      .stats-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
        gap: 10px;
        margin-bottom: 14px;
      }
      .stat-card {
        background: #ffffff;
        border: 1px solid var(--border);
        border-radius: 14px;
        padding: 14px 16px;
      }
      .stat-label {
        display: block;
        font-size: 12px;
        color: var(--muted);
        font-weight: 700;
        text-transform: uppercase;
      }
      .stat-value {
        display: block;
        font-size: 28px;
        font-weight: 900;
        margin: 4px 0;
      }
      .stat-value.warning {
        color: var(--warning);
      }
      .stat-sub {
        font-size: 12px;
        color: var(--muted);
      }
      .progress-bar {
        height: 8px;
        border-radius: 999px;
        background: #e2e8f0;
        overflow: hidden;
        margin-top: 6px;
      }
      .progress-fill {
        height: 100%;
        background: var(--success);
        transition: width 0.3s ease;
      }
      .toolbar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        margin-bottom: 12px;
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
      .search-input {
        width: 100%;
        min-height: 44px;
        padding: 0 14px;
        border-radius: 10px;
        border: 1.5px solid var(--border);
        background: #f8fafc;
        margin-bottom: 12px;
      }
      .empty-msg {
        text-align: center;
        color: var(--muted);
        padding: 20px 0;
      }
      .coupon-list {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .coupon-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 10px 12px;
        border-radius: 12px;
        border: 1px solid var(--border);
        background: #f8fafc;
      }
      .row-left {
        display: flex;
        align-items: center;
        gap: 10px;
        min-width: 0;
      }
      .row-seq {
        font-weight: 900;
        font-size: 15px;
        color: var(--primary);
        background: #e2e8f0;
        padding: 4px 8px;
        border-radius: 8px;
        flex-shrink: 0;
      }
      .row-name {
        font-weight: 700;
        font-size: 15px;
        word-break: break-word;
      }
      .row-meta {
        font-size: 12px;
        color: var(--muted);
      }
      .badge {
        font-size: 12px;
        font-weight: 800;
        padding: 4px 10px;
        border-radius: 999px;
        white-space: nowrap;
      }
      .badge-done {
        background: var(--success-bg);
        color: var(--success);
      }
      .badge-wait {
        background: var(--warning-bg);
        color: #b45309;
      }
      .badge-open {
        background: #dbeafe;
        color: #1d4ed8;
      }
    `,
  ],
})
export class AdminPainelComponent implements OnInit, OnDestroy {
  protected readonly Math = Math;
  private readonly supabase = inject(SupabaseService);
  private readonly router = inject(Router);

  stats = signal<Estatisticas | null>(null);
  cupons = signal<Cupom[]>([]);
  filtro = signal<'todos' | 'pendente' | 'resgatado' | 'lista_espera'>('todos');
  busca = signal('');
  carregando = signal(true);

  cuponsFiltrados = computed(() => {
    const q = this.busca().trim().toLowerCase();
    const list = this.cupons();
    if (!q) return list;
    return list.filter(
      (c) =>
        c.nome.toLowerCase().includes(q) ||
        c.congregacao.toLowerCase().includes(q) ||
        String(c.sequencial).includes(q),
    );
  });

  private unsubRealtime: (() => void) | null = null;
  private pollTimer: ReturnType<typeof setInterval> | null = null;

  async ngOnInit(): Promise<void> {
    await this.atualizarTudo();
    this.unsubRealtime = this.supabase.subscribeUpdates(() => {
      void this.atualizarTudo();
    });
    this.pollTimer = setInterval(() => {
      void this.atualizarTudo();
    }, 6000);
  }

  ngOnDestroy(): void {
    this.unsubRealtime?.();
    if (this.pollTimer) clearInterval(this.pollTimer);
  }

  async atualizarTudo(): Promise<void> {
    try {
      const [s, list] = await Promise.all([
        this.supabase.obterEstatisticas(),
        this.supabase.listarCupons(this.filtro()),
      ]);
      this.stats.set(s);
      this.cupons.set(list);
    } catch {
      if (!this.supabase.isAdminLoggedIn()) {
        await this.router.navigate(['/admin/login']);
      }
    } finally {
      this.carregando.set(false);
    }
  }

  async mudarFiltro(f: 'todos' | 'pendente' | 'resgatado' | 'lista_espera'): Promise<void> {
    this.filtro.set(f);
    this.carregando.set(true);
    await this.atualizarTudo();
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

  exportarCsv(): void {
    const rows = this.cuponsFiltrados();
    const header = [
      'Sequencial',
      'Nome',
      'Telefone',
      'Congregacao',
      'Tipo',
      'Status',
      'EmitidoEm',
      'ResgatadoEm',
    ];
    const escape = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [
      header.join(','),
      ...rows.map((r) =>
        [
          r.sequencial,
          r.nome,
          r.telefone ?? '',
          r.congregacao,
          r.tipo,
          r.status,
          r.emitido_em,
          r.resgatado_em ?? '',
        ]
          .map(escape)
          .join(','),
      ),
    ];
    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cupons-ebd-${this.filtro()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async sair(): Promise<void> {
    this.supabase.logoutAdmin();
    await this.router.navigate(['/admin/login']);
  }
}
