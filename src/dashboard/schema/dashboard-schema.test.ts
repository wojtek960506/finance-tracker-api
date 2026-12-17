import { describe, expect, it } from 'vitest';

import {
  DashboardInvestmentsSummarySchema,
  DashboardNetWorthSummarySchema,
  DashboardSportsSummarySchema,
  DashboardSummaryQuerySchema,
  DashboardSummaryResponseSchema,
  DashboardTransactionsSummarySchema,
  DashboardVehiclesSummarySchema,
} from './dashboard-schema';

describe('dashboard schemas', () => {
  it('validates query schema with defaults', () => {
    expect(DashboardSummaryQuerySchema.parse({})).toEqual({
      baseCurrency: 'PLN',
      recentLimit: 10,
    });
  });

  it('validates custom query schema parameters', () => {
    expect(
      DashboardSummaryQuerySchema.parse({
        baseCurrency: 'EUR',
        recentLimit: '15',
      }),
    ).toEqual({
      baseCurrency: 'EUR',
      recentLimit: 15,
    });
  });

  it('rejects invalid recentLimit bounds', () => {
    expect(() =>
      DashboardSummaryQuerySchema.parse({
        recentLimit: 0,
      }),
    ).toThrow();

    expect(() =>
      DashboardSummaryQuerySchema.parse({
        recentLimit: 25,
      }),
    ).toThrow();
  });

  it('validates netWorth summary schema with numeric and null survivalMonths', () => {
    const netWorth = {
      total: 142500,
      liquidCash: 88299.25,
      investments: 54200.75,
      survivalMonths: 28.5,
    };
    expect(DashboardNetWorthSummarySchema.parse(netWorth)).toEqual(netWorth);

    const netWorthNullSurvival = {
      total: 0,
      liquidCash: 0,
      investments: 0,
      survivalMonths: null,
    };
    expect(DashboardNetWorthSummarySchema.parse(netWorthNullSurvival)).toEqual(
      netWorthNullSurvival,
    );
  });

  it('validates transactions summary schema', () => {
    const transactions = {
      totalItems: 5,
      totalExpenseAmount: 120.5,
      totalIncomeAmount: 400,
      netAmount: 279.5,
      byCurrency: {
        PLN: {
          totalItems: 5,
          totalExpenseAmount: 120.5,
          totalIncomeAmount: 400,
          netAmount: 279.5,
        },
      },
    };
    expect(DashboardTransactionsSummarySchema.parse(transactions)).toEqual(transactions);
  });

  it('validates investments summary schema', () => {
    const investments = {
      totalCurrentValue: 50000,
      totalNetInvested: 45000,
      totalPnL: 5000,
      roiPercentage: 11.11,
      instrumentsCount: 4,
      netAmount: 5000,
    };
    expect(DashboardInvestmentsSummarySchema.parse(investments)).toEqual(investments);
  });

  it('validates vehicles summary schema', () => {
    const vehicles = {
      totalVehicles: 2,
      totalSpentPln: 1500,
      totalFuelSpentPln: 900,
      totalMaintenanceSpentPln: 400,
      totalEquipmentSpentPln: 200,
      netAmount: -1500,
    };
    expect(DashboardVehiclesSummarySchema.parse(vehicles)).toEqual(vehicles);
  });

  it('validates sports summary schema', () => {
    const sports = {
      totalCostPln: 800,
      totalEntries: 20,
      categoriesCount: 2,
      netAmount: -800,
    };
    expect(DashboardSportsSummarySchema.parse(sports)).toEqual(sports);
  });

  it('validates complete dashboard summary response schema', () => {
    const response = {
      baseCurrency: 'PLN' as const,
      netWorth: {
        total: 1000,
        liquidCash: 1000,
        investments: 0,
        survivalMonths: 20,
      },
      transactions: {
        totalItems: 1,
        totalExpenseAmount: 50,
        totalIncomeAmount: 0,
        netAmount: -50,
      },
      investments: {
        totalCurrentValue: 0,
        totalNetInvested: 0,
        totalPnL: 0,
        roiPercentage: 0,
        instrumentsCount: 0,
        netAmount: 0,
      },
      vehicles: {
        totalVehicles: 0,
        totalSpentPln: 0,
        totalFuelSpentPln: 0,
        totalMaintenanceSpentPln: 0,
        totalEquipmentSpentPln: 0,
        netAmount: 0,
      },
      sports: {
        totalCostPln: 0,
        totalEntries: 0,
        categoriesCount: 0,
        netAmount: 0,
      },
      recentTransactions: [
        {
          id: '60d0fe4f5311236168a109ca',
          ownerId: '60d0fe4f5311236168a109cb',
          kind: 'standard' as const,
          transactionType: 'expense' as const,
          amount: 50,
          currency: 'PLN' as const,
          date: new Date('2026-10-23T12:00:00Z'),
          description: 'Lunch',
          sourceIndex: 1,
          createdAt: new Date('2026-10-23T12:00:00Z'),
          updatedAt: new Date('2026-10-23T12:00:00Z'),
          category: {
            id: '60d0fe4f5311236168a109cc',
            name: 'Food',
            type: 'user' as const,
          },
          account: {
            id: '60d0fe4f5311236168a109cd',
            name: 'Main',
            type: 'user' as const,
          },
          paymentMethod: {
            id: '60d0fe4f5311236168a109ce',
            name: 'Card',
            type: 'user' as const,
          },
        },
      ],
    };

    expect(DashboardSummaryResponseSchema.parse(response)).toEqual(response);
  });
});
