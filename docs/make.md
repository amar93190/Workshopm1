# Scenarios Make (examples)

## A) Relance J+2 si statut != WON/LOST

### Condition
- lead.status n'est pas WON ou LOST
- lead.last_contacted_at est null ou < aujourd'hui - 2 jours

### Donnees envoyees
```
{
  "lead": {
    "id": "uuid",
    "company_name": "Societe Exemple",
    "contact_name": "Jean Dupont",
    "email": "jean@example.com",
    "status": "QUALIFIED",
    "last_contacted_at": "2024-02-10T10:00:00Z"
  },
  "latest_estimate": {
    "id": "uuid",
    "total_ttc": 4200,
    "currency": "EUR",
    "pdf_url": "https://app.exemple.com/api/estimates/uuid/pdf"
  }
}
```

## B) Export vers Google Sheets

### Frequence
- Toutes les nuits

### Donnees envoyees
```
{
  "leads": [
    {
      "id": "uuid",
      "created_at": "2024-02-10T10:00:00Z",
      "company_name": "Societe Exemple",
      "contact_name": "Jean Dupont",
      "email": "jean@example.com",
      "phone": "+33102030405",
      "status": "QUOTE_SENT",
      "score": 72,
      "last_contacted_at": "2024-02-12T08:30:00Z"
    }
  ],
  "estimates": [
    {
      "id": "uuid",
      "lead_id": "uuid",
      "created_at": "2024-02-10T10:05:00Z",
      "total_ttc": 4200,
      "currency": "EUR",
      "pdf_url": "https://app.exemple.com/api/estimates/uuid/pdf"
    }
  ]
}
```
