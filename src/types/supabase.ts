// Auto-generated from Supabase. Do not edit by hand.
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      _prisma_migrations: {
        Row: {
          applied_steps_count: number
          checksum: string
          finished_at: string | null
          id: string
          logs: string | null
          migration_name: string
          rolled_back_at: string | null
          started_at: string
        }
        Insert: {
          applied_steps_count?: number
          checksum: string
          finished_at?: string | null
          id: string
          logs?: string | null
          migration_name: string
          rolled_back_at?: string | null
          started_at?: string
        }
        Update: {
          applied_steps_count?: number
          checksum?: string
          finished_at?: string | null
          id?: string
          logs?: string | null
          migration_name?: string
          rolled_back_at?: string | null
          started_at?: string
        }
        Relationships: []
      }
      Alert: {
        Row: {
          alertType: string
          createdAt: string
          evidenceJson: string | null
          id: string
          message: string
          productId: string | null
          recommendedAction: string | null
          resolvedAt: string | null
          severity: string
          status: string
          title: string
          workspaceId: string
        }
        Insert: {
          alertType: string
          createdAt?: string
          evidenceJson?: string | null
          id: string
          message: string
          productId?: string | null
          recommendedAction?: string | null
          resolvedAt?: string | null
          severity?: string
          status?: string
          title: string
          workspaceId: string
        }
        Update: {
          alertType?: string
          createdAt?: string
          evidenceJson?: string | null
          id?: string
          message?: string
          productId?: string | null
          recommendedAction?: string | null
          resolvedAt?: string | null
          severity?: string
          status?: string
          title?: string
          workspaceId?: string
        }
        Relationships: [
          {
            foreignKeyName: "Alert_productId_fkey"
            columns: ["productId"]
            isOneToOne: false
            referencedRelation: "Product"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "Alert_workspaceId_fkey"
            columns: ["workspaceId"]
            isOneToOne: false
            referencedRelation: "Workspace"
            referencedColumns: ["id"]
          },
        ]
      }
      AuditLog: {
        Row: {
          action: string
          actorType: string
          actorUserId: string | null
          afterJson: string | null
          beforeJson: string | null
          createdAt: string
          id: string
          ipHash: string | null
          resourceId: string | null
          resourceType: string
          workspaceId: string | null
        }
        Insert: {
          action: string
          actorType?: string
          actorUserId?: string | null
          afterJson?: string | null
          beforeJson?: string | null
          createdAt?: string
          id: string
          ipHash?: string | null
          resourceId?: string | null
          resourceType: string
          workspaceId?: string | null
        }
        Update: {
          action?: string
          actorType?: string
          actorUserId?: string | null
          afterJson?: string | null
          beforeJson?: string | null
          createdAt?: string
          id?: string
          ipHash?: string | null
          resourceId?: string | null
          resourceType?: string
          workspaceId?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "AuditLog_workspaceId_fkey"
            columns: ["workspaceId"]
            isOneToOne: false
            referencedRelation: "Workspace"
            referencedColumns: ["id"]
          },
        ]
      }
      CompetitorMapping: {
        Row: {
          competitorBrand: string | null
          competitorProductId: string
          createdAt: string
          id: string
          ourProductId: string
          status: string
          updatedAt: string
          workspaceId: string
        }
        Insert: {
          competitorBrand?: string | null
          competitorProductId: string
          createdAt?: string
          id: string
          ourProductId: string
          status?: string
          updatedAt: string
          workspaceId: string
        }
        Update: {
          competitorBrand?: string | null
          competitorProductId?: string
          createdAt?: string
          id?: string
          ourProductId?: string
          status?: string
          updatedAt?: string
          workspaceId?: string
        }
        Relationships: [
          {
            foreignKeyName: "CompetitorMapping_competitorProductId_fkey"
            columns: ["competitorProductId"]
            isOneToOne: false
            referencedRelation: "Product"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "CompetitorMapping_ourProductId_fkey"
            columns: ["ourProductId"]
            isOneToOne: false
            referencedRelation: "Product"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "CompetitorMapping_workspaceId_fkey"
            columns: ["workspaceId"]
            isOneToOne: false
            referencedRelation: "Workspace"
            referencedColumns: ["id"]
          },
        ]
      }
      CreditLedger: {
        Row: {
          amount: number
          balanceAfter: number
          createdAt: string
          createdBy: string
          description: string
          entryType: string
          id: string
          idempotencyKey: string
          metadata: string | null
          referenceId: string
          referenceType: string
          walletId: string
          workspaceId: string
        }
        Insert: {
          amount: number
          balanceAfter: number
          createdAt?: string
          createdBy: string
          description: string
          entryType: string
          id: string
          idempotencyKey: string
          metadata?: string | null
          referenceId: string
          referenceType: string
          walletId: string
          workspaceId: string
        }
        Update: {
          amount?: number
          balanceAfter?: number
          createdAt?: string
          createdBy?: string
          description?: string
          entryType?: string
          id?: string
          idempotencyKey?: string
          metadata?: string | null
          referenceId?: string
          referenceType?: string
          walletId?: string
          workspaceId?: string
        }
        Relationships: [
          {
            foreignKeyName: "CreditLedger_walletId_fkey"
            columns: ["walletId"]
            isOneToOne: false
            referencedRelation: "Wallet"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "CreditLedger_workspaceId_fkey"
            columns: ["workspaceId"]
            isOneToOne: false
            referencedRelation: "Workspace"
            referencedColumns: ["id"]
          },
        ]
      }
      CreditPack: {
        Row: {
          active: boolean
          createdAt: string
          credits: number
          currency: string
          description: string | null
          id: string
          name: string
          priceMinor: number
          sortOrder: number
        }
        Insert: {
          active?: boolean
          createdAt?: string
          credits: number
          currency?: string
          description?: string | null
          id: string
          name: string
          priceMinor: number
          sortOrder?: number
        }
        Update: {
          active?: boolean
          createdAt?: string
          credits?: number
          currency?: string
          description?: string | null
          id?: string
          name?: string
          priceMinor?: number
          sortOrder?: number
        }
        Relationships: []
      }
      CreditRate: {
        Row: {
          active: boolean
          creditsPerTarget: number
          id: string
          marketplace: string
          pincodeMultiplier: number
          priceListId: string
          providerCostEstimateMinor: number
          requestType: string
        }
        Insert: {
          active?: boolean
          creditsPerTarget: number
          id: string
          marketplace: string
          pincodeMultiplier?: number
          priceListId: string
          providerCostEstimateMinor?: number
          requestType: string
        }
        Update: {
          active?: boolean
          creditsPerTarget?: number
          id?: string
          marketplace?: string
          pincodeMultiplier?: number
          priceListId?: string
          providerCostEstimateMinor?: number
          requestType?: string
        }
        Relationships: [
          {
            foreignKeyName: "CreditRate_priceListId_fkey"
            columns: ["priceListId"]
            isOneToOne: false
            referencedRelation: "PriceList"
            referencedColumns: ["id"]
          },
        ]
      }
      CreditReservation: {
        Row: {
          createdAt: string
          creditsReleased: number
          creditsReserved: number
          creditsSettled: number
          expiresAt: string
          id: string
          jobId: string
          status: string
          updatedAt: string
          workspaceId: string
        }
        Insert: {
          createdAt?: string
          creditsReleased?: number
          creditsReserved: number
          creditsSettled?: number
          expiresAt: string
          id: string
          jobId: string
          status?: string
          updatedAt: string
          workspaceId: string
        }
        Update: {
          createdAt?: string
          creditsReleased?: number
          creditsReserved?: number
          creditsSettled?: number
          expiresAt?: string
          id?: string
          jobId?: string
          status?: string
          updatedAt?: string
          workspaceId?: string
        }
        Relationships: [
          {
            foreignKeyName: "CreditReservation_workspaceId_fkey"
            columns: ["workspaceId"]
            isOneToOne: false
            referencedRelation: "Workspace"
            referencedColumns: ["id"]
          },
        ]
      }
      CustomerReview: {
        Row: {
          content: string
          id: string
          marketplace: string
          productAttributes: string | null
          productId: string
          rating: number
          reviewDate: string | null
          reviewIdentifier: string
          scrapedAt: string
          sentimentTag: string | null
          title: string | null
          verifiedPurchase: boolean | null
          workspaceId: string
        }
        Insert: {
          content: string
          id: string
          marketplace: string
          productAttributes?: string | null
          productId: string
          rating: number
          reviewDate?: string | null
          reviewIdentifier: string
          scrapedAt?: string
          sentimentTag?: string | null
          title?: string | null
          verifiedPurchase?: boolean | null
          workspaceId: string
        }
        Update: {
          content?: string
          id?: string
          marketplace?: string
          productAttributes?: string | null
          productId?: string
          rating?: number
          reviewDate?: string | null
          reviewIdentifier?: string
          scrapedAt?: string
          sentimentTag?: string | null
          title?: string | null
          verifiedPurchase?: boolean | null
          workspaceId?: string
        }
        Relationships: [
          {
            foreignKeyName: "CustomerReview_productId_fkey"
            columns: ["productId"]
            isOneToOne: false
            referencedRelation: "Product"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "CustomerReview_workspaceId_fkey"
            columns: ["workspaceId"]
            isOneToOne: false
            referencedRelation: "Workspace"
            referencedColumns: ["id"]
          },
        ]
      }
      Invoice: {
        Row: {
          billingAddress: string | null
          billingName: string
          fileUrl: string | null
          gstin: string | null
          id: string
          invoiceNumber: string
          issuedAt: string
          orderId: string
          taxBreakdownJson: string | null
          workspaceId: string
        }
        Insert: {
          billingAddress?: string | null
          billingName: string
          fileUrl?: string | null
          gstin?: string | null
          id: string
          invoiceNumber: string
          issuedAt?: string
          orderId: string
          taxBreakdownJson?: string | null
          workspaceId: string
        }
        Update: {
          billingAddress?: string | null
          billingName?: string
          fileUrl?: string | null
          gstin?: string | null
          id?: string
          invoiceNumber?: string
          issuedAt?: string
          orderId?: string
          taxBreakdownJson?: string | null
          workspaceId?: string
        }
        Relationships: [
          {
            foreignKeyName: "Invoice_orderId_fkey"
            columns: ["orderId"]
            isOneToOne: false
            referencedRelation: "Order"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "Invoice_workspaceId_fkey"
            columns: ["workspaceId"]
            isOneToOne: false
            referencedRelation: "Workspace"
            referencedColumns: ["id"]
          },
        ]
      }
      Order: {
        Row: {
          billingDetailsJson: string | null
          createdAt: string
          creditsToGrant: number
          currency: string
          id: string
          idempotencyKey: string
          orderNumber: string
          orderType: string
          priceListVersion: string
          status: string
          subtotalMinor: number
          taxMinor: number
          totalMinor: number
          updatedAt: string
          workspaceId: string
        }
        Insert: {
          billingDetailsJson?: string | null
          createdAt?: string
          creditsToGrant: number
          currency?: string
          id: string
          idempotencyKey: string
          orderNumber: string
          orderType: string
          priceListVersion?: string
          status?: string
          subtotalMinor: number
          taxMinor?: number
          totalMinor: number
          updatedAt: string
          workspaceId: string
        }
        Update: {
          billingDetailsJson?: string | null
          createdAt?: string
          creditsToGrant?: number
          currency?: string
          id?: string
          idempotencyKey?: string
          orderNumber?: string
          orderType?: string
          priceListVersion?: string
          status?: string
          subtotalMinor?: number
          taxMinor?: number
          totalMinor?: number
          updatedAt?: string
          workspaceId?: string
        }
        Relationships: [
          {
            foreignKeyName: "Order_workspaceId_fkey"
            columns: ["workspaceId"]
            isOneToOne: false
            referencedRelation: "Workspace"
            referencedColumns: ["id"]
          },
        ]
      }
      Payment: {
        Row: {
          amountMinor: number
          createdAt: string
          currency: string
          id: string
          method: string | null
          orderId: string
          paidAt: string | null
          provider: string
          providerOrderId: string | null
          providerPaymentId: string | null
          rawMetadata: string | null
          status: string
          updatedAt: string
          workspaceId: string
        }
        Insert: {
          amountMinor: number
          createdAt?: string
          currency?: string
          id: string
          method?: string | null
          orderId: string
          paidAt?: string | null
          provider?: string
          providerOrderId?: string | null
          providerPaymentId?: string | null
          rawMetadata?: string | null
          status?: string
          updatedAt: string
          workspaceId: string
        }
        Update: {
          amountMinor?: number
          createdAt?: string
          currency?: string
          id?: string
          method?: string | null
          orderId?: string
          paidAt?: string | null
          provider?: string
          providerOrderId?: string | null
          providerPaymentId?: string | null
          rawMetadata?: string | null
          status?: string
          updatedAt?: string
          workspaceId?: string
        }
        Relationships: [
          {
            foreignKeyName: "Payment_orderId_fkey"
            columns: ["orderId"]
            isOneToOne: false
            referencedRelation: "Order"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "Payment_workspaceId_fkey"
            columns: ["workspaceId"]
            isOneToOne: false
            referencedRelation: "Workspace"
            referencedColumns: ["id"]
          },
        ]
      }
      PaymentWebhookEvent: {
        Row: {
          eventType: string
          id: string
          payloadRedacted: string | null
          processedAt: string | null
          processingStatus: string
          provider: string
          providerEventId: string
          receivedAt: string
          signatureValid: boolean
        }
        Insert: {
          eventType: string
          id: string
          payloadRedacted?: string | null
          processedAt?: string | null
          processingStatus?: string
          provider?: string
          providerEventId: string
          receivedAt?: string
          signatureValid?: boolean
        }
        Update: {
          eventType?: string
          id?: string
          payloadRedacted?: string | null
          processedAt?: string | null
          processingStatus?: string
          provider?: string
          providerEventId?: string
          receivedAt?: string
          signatureValid?: boolean
        }
        Relationships: []
      }
      Pincode: {
        Row: {
          createdAt: string
          id: string
          isDefault: boolean
          label: string | null
          pincode: string
          status: string
          workspaceId: string
        }
        Insert: {
          createdAt?: string
          id: string
          isDefault?: boolean
          label?: string | null
          pincode: string
          status?: string
          workspaceId: string
        }
        Update: {
          createdAt?: string
          id?: string
          isDefault?: boolean
          label?: string | null
          pincode?: string
          status?: string
          workspaceId?: string
        }
        Relationships: [
          {
            foreignKeyName: "Pincode_workspaceId_fkey"
            columns: ["workspaceId"]
            isOneToOne: false
            referencedRelation: "Workspace"
            referencedColumns: ["id"]
          },
        ]
      }
      Plan: {
        Row: {
          active: boolean
          billingInterval: string
          createdAt: string
          currency: string
          featuresJson: string | null
          id: string
          includedCredits: number
          limitsJson: string | null
          name: string
          priceMinor: number
        }
        Insert: {
          active?: boolean
          billingInterval?: string
          createdAt?: string
          currency?: string
          featuresJson?: string | null
          id: string
          includedCredits?: number
          limitsJson?: string | null
          name: string
          priceMinor: number
        }
        Update: {
          active?: boolean
          billingInterval?: string
          createdAt?: string
          currency?: string
          featuresJson?: string | null
          id?: string
          includedCredits?: number
          limitsJson?: string | null
          name?: string
          priceMinor?: number
        }
        Relationships: []
      }
      PriceList: {
        Row: {
          createdAt: string
          currency: string
          effectiveFrom: string
          effectiveTo: string | null
          id: string
          name: string
          status: string
          version: string
        }
        Insert: {
          createdAt?: string
          currency?: string
          effectiveFrom?: string
          effectiveTo?: string | null
          id: string
          name: string
          status?: string
          version: string
        }
        Update: {
          createdAt?: string
          currency?: string
          effectiveFrom?: string
          effectiveTo?: string | null
          id?: string
          name?: string
          status?: string
          version?: string
        }
        Relationships: []
      }
      PriceSnapshot: {
        Row: {
          availabilityStatus: string
          buyboxStatus: string | null
          capturedAt: string
          currency: string
          discountPct: number
          id: string
          identifier: string
          jobId: string | null
          marketplace: string
          mrpMinor: number
          outcome: string
          pincode: string
          productId: string
          providerId: string
          rating: number
          reviewCount: number
          sellerName: string | null
          sellingPriceMinor: number
          workspaceId: string
        }
        Insert: {
          availabilityStatus: string
          buyboxStatus?: string | null
          capturedAt?: string
          currency?: string
          discountPct?: number
          id: string
          identifier: string
          jobId?: string | null
          marketplace: string
          mrpMinor: number
          outcome?: string
          pincode: string
          productId: string
          providerId?: string
          rating?: number
          reviewCount?: number
          sellerName?: string | null
          sellingPriceMinor: number
          workspaceId: string
        }
        Update: {
          availabilityStatus?: string
          buyboxStatus?: string | null
          capturedAt?: string
          currency?: string
          discountPct?: number
          id?: string
          identifier?: string
          jobId?: string | null
          marketplace?: string
          mrpMinor?: number
          outcome?: string
          pincode?: string
          productId?: string
          providerId?: string
          rating?: number
          reviewCount?: number
          sellerName?: string | null
          sellingPriceMinor?: number
          workspaceId?: string
        }
        Relationships: [
          {
            foreignKeyName: "PriceSnapshot_productId_fkey"
            columns: ["productId"]
            isOneToOne: false
            referencedRelation: "Product"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "PriceSnapshot_workspaceId_fkey"
            columns: ["workspaceId"]
            isOneToOne: false
            referencedRelation: "Workspace"
            referencedColumns: ["id"]
          },
        ]
      }
      Product: {
        Row: {
          brand: string | null
          createdAt: string
          createdBy: string
          id: string
          identifier: string
          marketplace: string
          productGroup: string | null
          productType: string
          productUrl: string | null
          sku: string | null
          status: string
          tags: string | null
          targetPriceCeilMinor: number | null
          targetPriceFloorMinor: number | null
          title: string
          updatedAt: string
          workspaceId: string
        }
        Insert: {
          brand?: string | null
          createdAt?: string
          createdBy: string
          id: string
          identifier: string
          marketplace: string
          productGroup?: string | null
          productType?: string
          productUrl?: string | null
          sku?: string | null
          status?: string
          tags?: string | null
          targetPriceCeilMinor?: number | null
          targetPriceFloorMinor?: number | null
          title: string
          updatedAt: string
          workspaceId: string
        }
        Update: {
          brand?: string | null
          createdAt?: string
          createdBy?: string
          id?: string
          identifier?: string
          marketplace?: string
          productGroup?: string | null
          productType?: string
          productUrl?: string | null
          sku?: string | null
          status?: string
          tags?: string | null
          targetPriceCeilMinor?: number | null
          targetPriceFloorMinor?: number | null
          title?: string
          updatedAt?: string
          workspaceId?: string
        }
        Relationships: [
          {
            foreignKeyName: "Product_workspaceId_fkey"
            columns: ["workspaceId"]
            isOneToOne: false
            referencedRelation: "Workspace"
            referencedColumns: ["id"]
          },
        ]
      }
      ProviderAttempt: {
        Row: {
          attemptNumber: number
          createdAt: string
          durationMs: number
          errorCode: string | null
          httpStatus: number
          id: string
          jobItemId: string
          provider: string
          providerCostMinor: number | null
          status: string
        }
        Insert: {
          attemptNumber: number
          createdAt?: string
          durationMs?: number
          errorCode?: string | null
          httpStatus?: number
          id: string
          jobItemId: string
          provider: string
          providerCostMinor?: number | null
          status: string
        }
        Update: {
          attemptNumber?: number
          createdAt?: string
          durationMs?: number
          errorCode?: string | null
          httpStatus?: number
          id?: string
          jobItemId?: string
          provider?: string
          providerCostMinor?: number | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "ProviderAttempt_jobItemId_fkey"
            columns: ["jobItemId"]
            isOneToOne: false
            referencedRelation: "ScrapeJobItem"
            referencedColumns: ["id"]
          },
        ]
      }
      Quote: {
        Row: {
          amountSubtotalMinor: number
          amountTotalMinor: number
          createdAt: string
          createdBy: string
          creditsAvailableAtQuote: number
          creditsRequired: number
          currency: string
          expiresAt: string
          id: string
          lineItemsJson: string
          priceListVersion: string
          quoteType: string
          status: string
          taxMinor: number
          updatedAt: string
          workspaceId: string
        }
        Insert: {
          amountSubtotalMinor: number
          amountTotalMinor: number
          createdAt?: string
          createdBy: string
          creditsAvailableAtQuote: number
          creditsRequired: number
          currency?: string
          expiresAt: string
          id: string
          lineItemsJson: string
          priceListVersion?: string
          quoteType?: string
          status?: string
          taxMinor: number
          updatedAt: string
          workspaceId: string
        }
        Update: {
          amountSubtotalMinor?: number
          amountTotalMinor?: number
          createdAt?: string
          createdBy?: string
          creditsAvailableAtQuote?: number
          creditsRequired?: number
          currency?: string
          expiresAt?: string
          id?: string
          lineItemsJson?: string
          priceListVersion?: string
          quoteType?: string
          status?: string
          taxMinor?: number
          updatedAt?: string
          workspaceId?: string
        }
        Relationships: [
          {
            foreignKeyName: "Quote_workspaceId_fkey"
            columns: ["workspaceId"]
            isOneToOne: false
            referencedRelation: "Workspace"
            referencedColumns: ["id"]
          },
        ]
      }
      Refund: {
        Row: {
          amountMinor: number
          approvedBy: string | null
          createdAt: string
          id: string
          orderId: string
          paymentId: string | null
          providerRefundId: string | null
          reason: string
          requestedBy: string
          status: string
          updatedAt: string
          workspaceId: string
        }
        Insert: {
          amountMinor: number
          approvedBy?: string | null
          createdAt?: string
          id: string
          orderId: string
          paymentId?: string | null
          providerRefundId?: string | null
          reason: string
          requestedBy: string
          status?: string
          updatedAt: string
          workspaceId: string
        }
        Update: {
          amountMinor?: number
          approvedBy?: string | null
          createdAt?: string
          id?: string
          orderId?: string
          paymentId?: string | null
          providerRefundId?: string | null
          reason?: string
          requestedBy?: string
          status?: string
          updatedAt?: string
          workspaceId?: string
        }
        Relationships: [
          {
            foreignKeyName: "Refund_orderId_fkey"
            columns: ["orderId"]
            isOneToOne: false
            referencedRelation: "Order"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "Refund_paymentId_fkey"
            columns: ["paymentId"]
            isOneToOne: false
            referencedRelation: "Payment"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "Refund_workspaceId_fkey"
            columns: ["workspaceId"]
            isOneToOne: false
            referencedRelation: "Workspace"
            referencedColumns: ["id"]
          },
        ]
      }
      ScrapeJob: {
        Row: {
          cancelledCount: number
          completedAt: string | null
          createdAt: string
          createdBy: string
          creditsEstimated: number
          creditsReleased: number
          creditsSettled: number
          failureCount: number
          id: string
          quoteId: string | null
          requestedTargetCount: number
          reservationId: string | null
          startedAt: string | null
          status: string
          successCount: number
          uniqueTargetCount: number
          updatedAt: string
          workspaceId: string
        }
        Insert: {
          cancelledCount?: number
          completedAt?: string | null
          createdAt?: string
          createdBy: string
          creditsEstimated?: number
          creditsReleased?: number
          creditsSettled?: number
          failureCount?: number
          id: string
          quoteId?: string | null
          requestedTargetCount?: number
          reservationId?: string | null
          startedAt?: string | null
          status?: string
          successCount?: number
          uniqueTargetCount?: number
          updatedAt: string
          workspaceId: string
        }
        Update: {
          cancelledCount?: number
          completedAt?: string | null
          createdAt?: string
          createdBy?: string
          creditsEstimated?: number
          creditsReleased?: number
          creditsSettled?: number
          failureCount?: number
          id?: string
          quoteId?: string | null
          requestedTargetCount?: number
          reservationId?: string | null
          startedAt?: string | null
          status?: string
          successCount?: number
          uniqueTargetCount?: number
          updatedAt?: string
          workspaceId?: string
        }
        Relationships: [
          {
            foreignKeyName: "ScrapeJob_quoteId_fkey"
            columns: ["quoteId"]
            isOneToOne: false
            referencedRelation: "Quote"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ScrapeJob_workspaceId_fkey"
            columns: ["workspaceId"]
            isOneToOne: false
            referencedRelation: "Workspace"
            referencedColumns: ["id"]
          },
        ]
      }
      ScrapeJobItem: {
        Row: {
          attemptCount: number
          completedAt: string | null
          creditsEstimated: number
          creditsSettled: number
          errorCode: string | null
          errorMessageSafe: string | null
          id: string
          identifier: string
          jobId: string
          marketplace: string
          pincode: string
          productId: string
          provider: string
          providerRequestId: string | null
          startedAt: string | null
          status: string
          workspaceId: string
        }
        Insert: {
          attemptCount?: number
          completedAt?: string | null
          creditsEstimated?: number
          creditsSettled?: number
          errorCode?: string | null
          errorMessageSafe?: string | null
          id: string
          identifier: string
          jobId: string
          marketplace: string
          pincode: string
          productId: string
          provider?: string
          providerRequestId?: string | null
          startedAt?: string | null
          status?: string
          workspaceId: string
        }
        Update: {
          attemptCount?: number
          completedAt?: string | null
          creditsEstimated?: number
          creditsSettled?: number
          errorCode?: string | null
          errorMessageSafe?: string | null
          id?: string
          identifier?: string
          jobId?: string
          marketplace?: string
          pincode?: string
          productId?: string
          provider?: string
          providerRequestId?: string | null
          startedAt?: string | null
          status?: string
          workspaceId?: string
        }
        Relationships: [
          {
            foreignKeyName: "ScrapeJobItem_jobId_fkey"
            columns: ["jobId"]
            isOneToOne: false
            referencedRelation: "ScrapeJob"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ScrapeJobItem_productId_fkey"
            columns: ["productId"]
            isOneToOne: false
            referencedRelation: "Product"
            referencedColumns: ["id"]
          },
        ]
      }
      Subscription: {
        Row: {
          cancelAtPeriodEnd: boolean
          createdAt: string
          currentPeriodEnd: string
          currentPeriodStart: string
          id: string
          planId: string
          provider: string
          providerSubscriptionId: string | null
          status: string
          updatedAt: string
          workspaceId: string
        }
        Insert: {
          cancelAtPeriodEnd?: boolean
          createdAt?: string
          currentPeriodEnd: string
          currentPeriodStart?: string
          id: string
          planId: string
          provider?: string
          providerSubscriptionId?: string | null
          status?: string
          updatedAt: string
          workspaceId: string
        }
        Update: {
          cancelAtPeriodEnd?: boolean
          createdAt?: string
          currentPeriodEnd?: string
          currentPeriodStart?: string
          id?: string
          planId?: string
          provider?: string
          providerSubscriptionId?: string | null
          status?: string
          updatedAt?: string
          workspaceId?: string
        }
        Relationships: [
          {
            foreignKeyName: "Subscription_planId_fkey"
            columns: ["planId"]
            isOneToOne: false
            referencedRelation: "Plan"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "Subscription_workspaceId_fkey"
            columns: ["workspaceId"]
            isOneToOne: false
            referencedRelation: "Workspace"
            referencedColumns: ["id"]
          },
        ]
      }
      User: {
        Row: {
          createdAt: string
          email: string
          emailVerifiedAt: string | null
          googleSub: string | null
          id: string
          name: string
          passwordHash: string | null
          role: string
          status: string
          updatedAt: string
        }
        Insert: {
          createdAt?: string
          email: string
          emailVerifiedAt?: string | null
          googleSub?: string | null
          id: string
          name: string
          passwordHash?: string | null
          role?: string
          status?: string
          updatedAt: string
        }
        Update: {
          createdAt?: string
          email?: string
          emailVerifiedAt?: string | null
          googleSub?: string | null
          id?: string
          name?: string
          passwordHash?: string | null
          role?: string
          status?: string
          updatedAt?: string
        }
        Relationships: []
      }
      Wallet: {
        Row: {
          availableCredits: number
          createdAt: string
          id: string
          reservedCredits: number
          updatedAt: string
          workspaceId: string
        }
        Insert: {
          availableCredits?: number
          createdAt?: string
          id: string
          reservedCredits?: number
          updatedAt: string
          workspaceId: string
        }
        Update: {
          availableCredits?: number
          createdAt?: string
          id?: string
          reservedCredits?: number
          updatedAt?: string
          workspaceId?: string
        }
        Relationships: [
          {
            foreignKeyName: "Wallet_workspaceId_fkey"
            columns: ["workspaceId"]
            isOneToOne: false
            referencedRelation: "Workspace"
            referencedColumns: ["id"]
          },
        ]
      }
      Workspace: {
        Row: {
          createdAt: string
          defaultCurrency: string
          id: string
          name: string
          ownerUserId: string
          slug: string
          status: string
          timezone: string
          updatedAt: string
        }
        Insert: {
          createdAt?: string
          defaultCurrency?: string
          id: string
          name: string
          ownerUserId: string
          slug: string
          status?: string
          timezone?: string
          updatedAt: string
        }
        Update: {
          createdAt?: string
          defaultCurrency?: string
          id?: string
          name?: string
          ownerUserId?: string
          slug?: string
          status?: string
          timezone?: string
          updatedAt?: string
        }
        Relationships: []
      }
      WorkspaceMember: {
        Row: {
          id: string
          invitedBy: string | null
          joinedAt: string
          role: string
          userId: string
          workspaceId: string
        }
        Insert: {
          id: string
          invitedBy?: string | null
          joinedAt?: string
          role?: string
          userId: string
          workspaceId: string
        }
        Update: {
          id?: string
          invitedBy?: string | null
          joinedAt?: string
          role?: string
          userId?: string
          workspaceId?: string
        }
        Relationships: [
          {
            foreignKeyName: "WorkspaceMember_userId_fkey"
            columns: ["userId"]
            isOneToOne: false
            referencedRelation: "User"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "WorkspaceMember_workspaceId_fkey"
            columns: ["workspaceId"]
            isOneToOne: false
            referencedRelation: "Workspace"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
