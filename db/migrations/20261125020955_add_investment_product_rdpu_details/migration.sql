-- AlterTable
ALTER TABLE "investment_products" ADD COLUMN "historicalReturn1YrBps" INTEGER;
ALTER TABLE "investment_products" ADD COLUMN "historicalReturnAsOf" DATETIME;
ALTER TABLE "investment_products" ADD COLUMN "historicalReturnPeriod" TEXT;
ALTER TABLE "investment_products" ADD COLUMN "investmentManager" TEXT;
ALTER TABLE "investment_products" ADD COLUMN "prospectusSummary" TEXT;
