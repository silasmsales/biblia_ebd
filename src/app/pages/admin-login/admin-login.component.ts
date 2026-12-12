import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { SupabaseService } from '../../core/supabase.service';

@Component({
  selector: 'app-admin-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <main class="page-shell">
      <div class="container">
        <header class="brand-header">
          <span class="brand-badge">ADTAg • Equipe EBD</span>
          <h1>Acesso Administrativo</h1>
          <p>Informe a senha master para liberar o leitor e o painel</p>
        </header>

        <section class="card">
          <form (ngSubmit)="entrar()">
            <div class="field">
              <label for="senha">Senha Master</label>
              <input
                id="senha"
                name="senha"
                type="password"
                [(ngModel)]="senha"
                placeholder="Digite a senha master"
                autocomplete="current-password"
                required
              />
            </div>

            @if (erro()) {
              <p class="error-msg" role="alert">{{ erro() }}</p>
            }

            <button class="btn btn-primary" type="submit" [disabled]="loading()">
              {{ loading() ? 'Validando...' : 'Entrar' }}
            </button>
          </form>
        </section>

        <footer class="footer-link">
          <a routerLink="/">Voltar ao formulário público</a>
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
      }
      input {
        width: 100%;
        min-height: 48px;
        padding: 0 14px;
        border-radius: 12px;
        border: 1.5px solid var(--border);
        background: #f8fafc;
        outline: none;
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
      .footer-link {
        margin-top: 20px;
        text-align: center;
      }
      .footer-link a {
        font-size: 13px;
        color: var(--muted);
        text-decoration: none;
      }
    `,
  ],
})
export class AdminLoginComponent implements OnInit {
  private readonly supabase = inject(SupabaseService);
  private readonly router = inject(Router);

  senha = '';
  loading = signal(false);
  erro = signal('');

  ngOnInit(): void {
    if (this.supabase.isAdminLoggedIn()) {
      this.router.navigate(['/admin/resgatar'], { replaceUrl: true });
    }
  }

  async entrar(): Promise<void> {
    this.erro.set('');
    if (!this.senha.trim()) {
      this.erro.set('Digite a senha master.');
      return;
    }

    this.loading.set(true);
    try {
      const ok = await this.supabase.loginAdmin(this.senha);
      if (ok) {
        await this.router.navigate(['/admin/resgatar'], { replaceUrl: true });
      } else {
        this.erro.set('Senha incorreta.');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao validar senha.';
      this.erro.set(msg);
    } finally {
      this.loading.set(false);
    }
  }
}
