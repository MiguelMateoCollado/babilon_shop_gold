-- CreateTable
CREATE TABLE "Product" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "functionalCategory" TEXT NOT NULL,
    "unitOfMeasure" TEXT NOT NULL,
    "unitPrice" REAL NOT NULL,
    "yieldDays" REAL NOT NULL,
    "impactLevel" TEXT NOT NULL DEFAULT 'OPERATIVO',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "InventoryItem" (
    "productId" TEXT NOT NULL PRIMARY KEY,
    "currentQuantity" REAL NOT NULL,
    "expirationDate" DATETIME,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "InventoryItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ShoppingCycle" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "cycleStartDate" DATETIME NOT NULL,
    "budgetCap" REAL NOT NULL,
    "horizonDays" INTEGER NOT NULL,
    "priceBufferPercent" REAL NOT NULL,
    "savingsPercent" REAL NOT NULL,
    "debtPercent" REAL NOT NULL,
    "deficitStrategy" TEXT NOT NULL,
    "finalStatus" TEXT NOT NULL,
    "totalAllocated" REAL NOT NULL,
    "surplus" REAL NOT NULL,
    "savingsAmount" REAL NOT NULL,
    "debtAmount" REAL NOT NULL,
    "vitalCoveragePercent" REAL NOT NULL,
    "vitalPressurePercent" REAL NOT NULL,
    "cartQualityScore" REAL NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "CycleItem" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "cycleId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "productName" TEXT NOT NULL,
    "functionalCategory" TEXT NOT NULL,
    "priority" TEXT NOT NULL,
    "netQuantity" REAL NOT NULL,
    "unitPrice" REAL NOT NULL,
    "totalCost" REAL NOT NULL,
    "costBenefitScore" REAL NOT NULL,
    "status" TEXT NOT NULL,
    CONSTRAINT "CycleItem_cycleId_fkey" FOREIGN KEY ("cycleId") REFERENCES "ShoppingCycle" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "Product_functionalCategory_idx" ON "Product"("functionalCategory");

-- CreateIndex
CREATE INDEX "ShoppingCycle_createdAt_idx" ON "ShoppingCycle"("createdAt");

-- CreateIndex
CREATE INDEX "CycleItem_cycleId_idx" ON "CycleItem"("cycleId");
