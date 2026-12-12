import { Routes } from '@angular/router';
import { adminGuard } from './core/admin.guard';
import { AdminLoginComponent } from './pages/admin-login/admin-login.component';
import { AdminPainelComponent } from './pages/admin-painel/admin-painel.component';
import { AdminResgatarComponent } from './pages/admin-resgatar/admin-resgatar.component';
import { CupomComponent } from './pages/cupom/cupom.component';
import { EmitirComponent } from './pages/emitir/emitir.component';

export const routes: Routes = [
  { path: '', component: EmitirComponent },
  { path: 'cupom/:codigo', component: CupomComponent },
  { path: 'admin', redirectTo: 'admin/resgatar', pathMatch: 'full' },
  { path: 'admin/login', component: AdminLoginComponent },
  { path: 'admin/resgatar', component: AdminResgatarComponent, canActivate: [adminGuard] },
  { path: 'admin/painel', component: AdminPainelComponent, canActivate: [adminGuard] },
  { path: '**', redirectTo: '' },
];
