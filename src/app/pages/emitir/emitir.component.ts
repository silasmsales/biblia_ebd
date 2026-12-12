import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

@Component({
  selector: 'app-emitir',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <main class="page-shell">
      <div class="container">
        <header class="brand-header">
          <span class="brand-badge">ADTAg • EBD</span>
          <h1>Distribuição de Bíblias</h1>
          <p>Apresente seu cupom impresso após a EBD para retirar sua Bíblia.</p>
        </header>

        <section class="card">
          <form (ngSubmit)="consultar()">
            <div class="field">
              <label for="codigo">Consultar Cupom pelo Código</label>
              <input
                id="codigo"
                name="codigo"
                type="text"
                [(ngModel)]="codigo"
                placeholder="Ex: A1B2C3D4"
                autocomplete="off"
                required
              />
            </div>

            <button class="btn btn-primary" type="submit">
              Verificar Status do Cupom
            </button>
          </form>
        </section>

        <footer class="footer-link">
          <a routerLink="/admin">Área Administrativa (Equipe)</a>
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
        text-transform: uppercase;
        outline: none;
      }
      input:focus {
        border-color: var(--accent);
        background: #ffffff;
      }
      .footer-link {
        margin-top: 24px;
        text-align: center;
      }
      .footer-link a {
        font-size: 14px;
        font-weight: 600;
        color: var(--muted);
        text-decoration: none;
      }
      .footer-link a:hover {
        text-decoration: underline;
      }
    `,
  ],
})
export class EmitirComponent {
  private readonly router = inject(Router);
  codigo = '';

  async consultar(): Promise<void> {
    const clean = this.codigo.trim().toUpperCase();
    if (!clean) return;
    await this.router.navigate(['/cupom', clean]);
  }
}
