# Brief2 Workshop

Projet Next.js (App Router) + TypeScript + Tailwind + shadcn/ui, connecte a Supabase, Typeform, Resend et generation PDF.

## Setup

1) Installer les dependances

```bash
npm install
```

2) Creer un fichier `.env.local`

```
SUPABASE_URL=your-supabase-url
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
SUPABASE_ANON_KEY=your-anon-key
RESEND_API_KEY=your-resend-key
EMAIL_FROM=Terroir Society <devis@domaine.com>
EMAIL_REPLY_TO=
ADMIN_PASSWORD=change-me
NEXT_PUBLIC_APP_URL=http://localhost:3000
CHROME_EXECUTABLE_PATH=
```

3) Appliquer le schema Supabase

Dans le SQL editor Supabase, executer `supabase/schema.sql`.

4) Lancer en local

```bash
npm run dev
```

## Typeform webhook

URL de webhook a configurer dans Typeform:

```
http://localhost:3000/api/typeform/webhook
```

### Mapping attendu (question `ref`)
- `company_name`
- `contact_name`
- `email`
- `phone`
- `quantity`
- `product_type` (labels: vin | champagne | sans_alcool)
- `standing` (labels: decouverte | signature | prestige)
- `delivery_type` (labels: groupee | individuelle)
- `options` (labels: personnalisation | carte | message | packaging_premium)

### Test avec curl

```bash
curl -X POST http://localhost:3000/api/typeform/webhook \
  -H "Content-Type: application/json" \
  -d '{
    "form_response": {
      "token": "response_123",
      "submitted_at": "2024-02-10T10:00:00Z",
      "answers": [
        {"type": "text", "field": {"ref": "company_name"}, "text": "Maison Example"},
        {"type": "text", "field": {"ref": "contact_name"}, "text": "Jean Dupont"},
        {"type": "email", "field": {"ref": "email"}, "email": "jean@example.com"},
        {"type": "phone_number", "field": {"ref": "phone"}, "phone_number": "+33102030405"},
        {"type": "number", "field": {"ref": "quantity"}, "number": 24},
        {"type": "choice", "field": {"ref": "product_type"}, "choice": {"label": "vin"}},
        {"type": "choice", "field": {"ref": "standing"}, "choice": {"label": "signature"}},
        {"type": "choice", "field": {"ref": "delivery_type"}, "choice": {"label": "groupee"}},
        {"type": "choices", "field": {"ref": "options"}, "choices": {"labels": ["carte", "message"]}}
      ]
    }
  }'
```

## PDF (Puppeteer)

Le rendu PDF utilise `puppeteer-core` et `@sparticuz/chromium` pour compatibilite serverless.
En local, vous pouvez definir `CHROME_EXECUTABLE_PATH` vers un binaire Chrome/Chromium si besoin.

## Admin

Les routes `/admin/*` sont protegees par Basic Auth.
Utilisez l'utilisateur `admin` et le mot de passe `ADMIN_PASSWORD`.

## Deploy notes

- Fournir les variables d'environnement ci-dessus.
- Sur Vercel, `@sparticuz/chromium` fonctionne en serverless.
- Assurez-vous que `NEXT_PUBLIC_APP_URL` pointe sur le domaine public.
