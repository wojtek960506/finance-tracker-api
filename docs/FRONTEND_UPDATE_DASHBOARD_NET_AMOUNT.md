# API Update: Signed `netAmount` on Dashboard Domain Summaries

## Overview

To simplify rendering summary cards and displaying net balances across domains without manual client-side calculations, a dedicated `netAmount` field has been added to each domain summary in `GET /api/dashboard/summary`.

---

## 1. Contract Changes

```typescript
// 1. Transactions
interface DashboardTransactionsSummaryDTO {
  totalItems: number;
  totalExpenseAmount: number;
  totalIncomeAmount: number;
  netAmount: number; // totalIncomeAmount - totalExpenseAmount (in baseCurrency)
  byCurrency?: Record<
    string,
    {
      totalItems: number;
      totalExpenseAmount: number;
      totalIncomeAmount: number;
      netAmount: number; // totalIncomeAmount - totalExpenseAmount (per currency)
    }
  >;
}

// 2. Investments
interface DashboardInvestmentsSummaryDTO {
  totalCurrentValue: number;
  totalNetInvested: number;
  totalPnL: number;
  roiPercentage: number;
  instrumentsCount: number;
  netAmount: number; // equals totalPnL (+ for gains, - for losses)
}

// 3. Vehicles
interface DashboardVehiclesSummaryDTO {
  totalVehicles: number;
  totalSpentPln: number;
  totalFuelSpentPln: number;
  totalMaintenanceSpentPln: number;
  totalEquipmentSpentPln: number;
  netAmount: number; // -totalSpentPln (negative sign as expenditure)
}

// 4. Sports
interface DashboardSportsSummaryDTO {
  totalCostPln: number;
  totalEntries: number;
  categoriesCount: number;
  netAmount: number; // -totalCostPln (negative sign as expenditure)
}
```

---

## 2. Sign Conventions

| Domain | `netAmount` Formula | Sign Logic | Example |
| :--- | :--- | :--- | :--- |
| **Transactions** | `totalIncomeAmount - totalExpenseAmount` | Positive if cash flow positive, negative if in deficit | `+12559.50` |
| **Investments** | `totalPnL` (`currentValue - netInvested`) | Positive for capital gain, negative for capital loss | `+6200.75` / `-850.00` |
| **Vehicles** | `-totalSpentPln` | Always negative or `0` (represents outgoing costs) | `-8450.20` |
| **Sports** | `-totalCostPln` | Always negative or `0` (represents outgoing costs) | `-1820.00` |

---

## 3. Updated Example Payload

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

## 4. OpenAPI Specification

The updated schema has been re-exported to:
- [`openapi.json`](file:///home/wojtek960506/Programming/own_projects/finance-tracker/finance-tracker-api/openapi.json)
- Interactive Swagger UI: `/docs`
