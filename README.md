# Sistema de Cupons EBD — ADTAg (600 Bíblias)

Aplicação **mobile-first** em Angular (GitHub Pages) + Supabase para emissão de cupons durante o culto e entrega rápida após a EBD.

## 1. Configurar o Supabase

1. Acesse o **SQL Editor** do seu projeto no Supabase.
2. Cole e execute o conteúdo completo de [`supabase/schema.sql`](supabase/schema.sql).
3. A senha master inicial da área administrativa é `ebdadtag` (armazenada apenas como hash SHA-256 na tabela privada `app_config` do Supabase).
   - Para alterar a senha depois, execute no SQL Editor:
     ```sql
     update public.app_config
     set value = encode(extensions.digest('NOVA_SENHA', 'sha256'), 'hex')
     where key = 'admin_hash';
     ```

## 2. Rodar localmente

```bash
npm install
npm start
```

- **Parte pública**: `http://localhost:4200/#/`
- **Área administrativa**: `http://localhost:4200/#/admin`

## 3. Deploy no GitHub Pages

O repositório já inclui o workflow [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml).
No GitHub, acesse **Settings → Pages → Build and deployment → Source** e selecione **GitHub Actions**. Ao fazer `git push` na branch `main` ou `master`, o site será publicado automaticamente.
