# Frontend Integration Note: Unified Home Dashboard Summary Endpoint

## Overview

In response to the frontend specification, the backend provides the dedicated consolidated dashboard summary endpoint:

- **Endpoint:** `GET /api/dashboard/summary`
- **Module:** `@dashboard`
- **Authentication:** Required (`Bearer <JWT>`)
- **OpenAPI Tag:** `Dashboard`

This endpoint eliminates the need for 5 separate roundtrips (`/transactions/totals`, `/transactions/?limit=10`, `/investments/summary/`, `/vehicles/summary`, `/sports/stats/`) when loading the landing/home dashboard page (`/`).

---

## 1. Request Details

### Query Parameters

| Parameter | Type | Required | Default | Description |
| :--- | :--- | :--- | :--- | :--- |
| `baseCurrency` | `string` (enum) | No | `"PLN"` | Target base currency for multi-currency conversion and normalized portfolio valuation metrics. |
| `recentLimit` | `integer` | No | `10` | Number of recent transactions to return. Clamped between `1` and `20`. |

Example requests:
```http
GET /api/dashboard/summary
GET /api/dashboard/summary?baseCurrency=EUR&recentLimit=5
```

---

## 2. Response Structure & TypeScript Contract

### DTO Schema

```typescript
export interface DashboardTransactionCurrencyItemDTO {
  totalItems: number;
  totalExpenseAmount: number;
  totalIncomeAmount: number;
  netAmount: number; // income - expense
}

export interface DashboardTransactionsSummaryDTO {
  totalItems: number;
  totalExpenseAmount: number;
  totalIncomeAmount: number;
  netAmount: number; // totalIncomeAmount - totalExpenseAmount (in baseCurrency)
  byCurrency?: Record<string, DashboardTransactionCurrencyItemDTO>;
}

export interface DashboardInvestmentsSummaryDTO {
  totalCurrentValue: number;
  totalNetInvested: number;
  totalPnL: number;
  roiPercentage: number;
  instrumentsCount: number;
  netAmount: number; // totalPnL (with +/- sign indicating gain or loss)
}

export interface DashboardVehiclesSummaryDTO {
  totalVehicles: number;
  totalSpentPln: number;
  totalFuelSpentPln: number;
  totalMaintenanceSpentPln: number;
  totalEquipmentSpentPln: number;
  netAmount: number; // -totalSpentPln (negative sign as expenditure)
}

export interface DashboardSportsSummaryDTO {
  totalCostPln: number;
  totalEntries: number;
  categoriesCount: number;
  netAmount: number; // -totalCostPln (negative sign as expenditure)
}

export interface DashboardSummaryResponseDTO {
  baseCurrency: string;
  transactions: DashboardTransactionsSummaryDTO;
  investments: DashboardInvestmentsSummaryDTO;
  vehicles: DashboardVehiclesSummaryDTO;
  sports: DashboardSportsSummaryDTO;
  recentTransactions: TransactionResponse[];
}
```

> **Note on `recentTransactions`:**  
> The items in `recentTransactions` strictly adhere to the standard `TransactionResponse` schema already returned by `GET /api/transactions/`, including populated `category`, `account`, and `paymentMethod` relation objects.

---

## 3. Aggregation & Signed Net Amount Behavior

Each domain provides a dedicated signed `netAmount` representing its net financial impact:

1. **Transactions (`transactions`):**
   - Counts and sums active (non-trashed) transactions.
   - `netAmount`: `totalIncomeAmount - totalExpenseAmount` (normalized into `baseCurrency`).
   - `byCurrency[code].netAmount`: `totalIncomeAmount - totalExpenseAmount` for that specific currency.

2. **Investments (`investments`):**
   - Aggregates portfolio valuations normalized to `baseCurrency`.
   - `netAmount`: equal to `totalPnL` (positive for gains, negative for losses).
   - If the user has no investment instruments or operations, all numeric fields default to `0`.

3. **Vehicles (`vehicles`):**
   - Aggregates vehicle fleet metrics (all in PLN).
   - `netAmount`: `-totalSpentPln` (negative sign indicating expenditure).

4. **Sports (`sports`):**
   - Aggregates total sports expenditure, activities count, and categories count.
   - `netAmount`: `-totalCostPln` (negative sign indicating expenditure).

5. **Recent Transactions (`recentTransactions`):**
   - Returns up to `recentLimit` (default `10`) transactions ordered descending by date (`date: desc, sourceIndex: desc`).

---

## 4. Example JSON Response

```json
{
  "baseCurrency": "PLN",
  "transactions": {
    "totalItems": 142,
    "totalExpenseAmount": 15840.50,
    "totalIncomeAmount": 28400.00,
    "netAmount": 12559.50,
    "byCurrency": {
      "PLN": {
        "totalItems": 130,
        "totalExpenseAmount": 14200.50,
        "totalIncomeAmount": 28400.00,
        "netAmount": 14199.50
      },
      "EUR": {
        "totalItems": 12,
        "totalExpenseAmount": 380.00,
        "totalIncomeAmount": 0.00,
        "netAmount": -380.00
      }
    }
  },
  "investments": {
    "totalCurrentValue": 54200.75,
    "totalNetInvested": 48000.00,
    "totalPnL": 6200.75,
    "roiPercentage": 12.92,
    "instrumentsCount": 8,
    "netAmount": 6200.75
  },
  "vehicles": {
    "totalVehicles": 2,
    "totalSpentPln": 8450.20,
    "totalFuelSpentPln": 4820.00,
    "totalMaintenanceSpentPln": 2980.20,
    "totalEquipmentSpentPln": 650.00,
    "netAmount": -8450.20
  },
  "sports": {
    "totalCostPln": 1820.00,
    "totalEntries": 46,
    "categoriesCount": 3,
    "netAmount": -1820.00
  },
  "recentTransactions": [
    {
      "id": "6718d7f023ac20473cfca1a2",
      "ownerId": "6718d7f023ac20473cfca1a1",
      "kind": "standard",
      "transactionType": "expense",
      "amount": 145.50,
      "currency": "PLN",
      "date": "2026-10-23T12:30:00.000Z",
      "description": "Weekly grocery shopping",
      "sourceIndex": 120,
      "category": {
        "id": "6718d7f023ac20473cfca1a3",
        "name": "Groceries",
        "type": "user"
      },
      "account": {
        "id": "6718d7f023ac20473cfca1a4",
        "name": "Main Checking Account",
        "type": "user"
      },
      "paymentMethod": {
        "id": "6718d7f023ac20473cfca1a5",
        "name": "Debit Card",
        "type": "user"
      },
      "createdAt": "2026-10-23T12:35:00.000Z",
      "updatedAt": "2026-10-23T12:35:00.000Z"
    }
  ]
}
```

---

## 5. OpenAPI Specification & Types Generation

The OpenAPI schema is available in:
- Repository file: [`openapi.json`](file:///home/wojtek960506/Programming/own_projects/finance-tracker/finance-tracker-api/openapi.json)
- Interactive Swagger UI: `/docs`
- Component Schemas:
  - `DashboardSummaryResponse`
  - `DashboardTransactionsSummary`
  - `DashboardTransactionCurrencyItem`
  - `DashboardInvestmentsSummary`
  - `DashboardVehiclesSummary`
  - `DashboardSportsSummary`
  - `TransactionResponse`
