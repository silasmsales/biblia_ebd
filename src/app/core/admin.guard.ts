import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SupabaseService } from './supabase.service';

export const adminGuard: CanActivateFn = () => {
  const supabase = inject(SupabaseService);
  const router = inject(Router);
  if (supabase.isAdminLoggedIn()) {
    return true;
  }
  return router.createUrlTree(['/admin/login']);
};
