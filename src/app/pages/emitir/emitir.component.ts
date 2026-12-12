import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { SupabaseService } from '../../core/supabase.service';

@Component({
  selector: 'app-emitir',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <main class="page-shell">
      <div class="container">
        <header class="brand-header">
          <span class="brand-badge">ADTAg • EBD</span>
          <h1>Retirada de Bíblias</h1>
          <p>Preencha seus dados para gerar seu cupom individual</p>
        </header>

        <section class="card">
          <form (ngSubmit)="submit()" novalidate>
            <div class="field">
              <label for="nome">Nome completo</label>
              <input
                id="nome"
                name="nome"
                type="text"
                [(ngModel)]="nome"
                placeholder="Ex: Maria Oliveira"
                autocomplete="name"
                required
              />
            </div>

            <div class="field">
              <label for="telefone">Telefone (WhatsApp)</label>
              <input
                id="telefone"
                name="telefone"
                type="tel"
                inputmode="tel"
                [ngModel]="telefone"
                (ngModelChange)="onPhoneChange($event)"
                placeholder="(00) 00000-0000"
                autocomplete="tel"
                maxlength="15"
                required
              />
            </div>

            <div class="field">
              <label for="congregacao">Congregação</label>
              <input
                id="congregacao"
                name="congregacao"
                type="text"
                [(ngModel)]="congregacao"
                placeholder="Ex: Sede, Setor Norte..."
                required
              />
            </div>

            @if (erro()) {
              <p class="error-msg" role="alert">{{ erro() }}</p>
            }

            <button class="btn btn-primary" type="submit" [disabled]="loading()">
              {{ loading() ? 'Gerando cupom...' : 'Gerar Meu Cupom' }}
            </button>
          </form>

          <p class="hint">
            Cada pessoa deve gerar seu próprio cupom no seu celular.
          </p>
        </section>

        <footer class="footer-link">
          <a routerLink="/admin">Área da Equipe</a>
        </footer>
      </div>
    </main>
  `,
  styles: [
    `
      .field {
        display: flex;
        flex-direction: column;
        gap: 6px;
        margin-bottom: 14px;
      }
      label {
        font-size: 14px;
        font-weight: 700;
        color: var(--text);
      }
      input {
        width: 100%;
        min-height: 48px;
        padding: 0 14px;
        border-radius: 12px;
        border: 1.5px solid var(--border);
        background: #f8fafc;
        color: var(--text);
        outline: none;
        transition: border-color 0.15s ease, background-color 0.15s ease;
      }
      input:focus {
        border-color: var(--accent);
        background: #ffffff;
      }
      .error-msg {
        margin: 0 0 12px;
        padding: 10px 12px;
        border-radius: 10px;
        background: var(--danger-bg);
        color: var(--danger);
        font-size: 14px;
        font-weight: 600;
      }
      .hint {
        margin: 14px 0 0;
        text-align: center;
        font-size: 12px;
        color: var(--muted);
      }
      .footer-link {
        margin-top: 20px;
        text-align: center;
      }
      .footer-link a {
        font-size: 13px;
        color: var(--muted);
        text-decoration: none;
      }
      .footer-link a:hover {
        text-decoration: underline;
      }
    `,
  ],
})
export class EmitirComponent implements OnInit {
  private readonly supabase = inject(SupabaseService);
  private readonly router = inject(Router);

  nome = '';
  telefone = '';
  congregacao = '';

  loading = signal(false);
  erro = signal('');

  ngOnInit(): void {
    const existingCode = this.supabase.getLocalCouponCode();
    if (existingCode) {
      this.router.navigate(['/cupom', existingCode], { replaceUrl: true });
    }
  }

  onPhoneChange(value: string): void {
    const digits = value.replace(/\D/g, '').slice(0, 11);
    if (digits.length <= 2) {
      this.telefone = digits;
    } else if (digits.length <= 6) {
      this.telefone = `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
    } else if (digits.length <= 10) {
      this.telefone = `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
    } else {
      this.telefone = `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
    }
  }

  async submit(): Promise<void> {
    this.erro.set('');
    const nome = this.nome.trim();
    const digits = this.telefone.replace(/\D/g, '');
    const congregacao = this.congregacao.trim();

    if (nome.length < 2) {
      this.erro.set('Informe seu nome completo.');
      return;
    }
    if (digits.length < 10) {
      this.erro.set('Informe um telefone válido com DDD.');
      return;
    }
    if (congregacao.length < 2) {
      this.erro.set('Informe sua congregação.');
      return;
    }

    this.loading.set(true);
    try {
      const cupom = await this.supabase.emitirCupom(nome, this.telefone.trim(), congregacao);
      await this.router.navigate(['/cupom', cupom.codigo], { replaceUrl: true });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Não foi possível gerar o cupom.';
      this.erro.set(msg);
    } finally {
      this.loading.set(false);
    }
  }
}
