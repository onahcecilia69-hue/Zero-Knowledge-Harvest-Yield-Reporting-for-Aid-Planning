(define-constant ERR-NOT-REGISTERED u100)
(define-constant ERR-INVALID-PROOF u101)
(define-constant ERR-DUPLICATE-SUBMISSION u102)
(define-constant ERR-NOT-AUTHORIZED u103)
(define-constant ERR-INVALID-REGION u104)
(define-constant ERR-INVALID-PROOF-HASH u105)
(define-constant ERR-PROOF-EXPIRED u106)
(define-constant ERR-AGGREGATE-FAILED u107)
(define-constant ERR-REWARD-FAILED u108)
(define-constant ERR-INVALID-REPORT-ID u109)
(define-constant ERR-INVALID-TIMESTAMP u110)
(define-constant ERR-AUTHORITY-NOT-VERIFIED u111)
(define-constant ERR-INVALID-PROOF-LENGTH u112)
(define-constant ERR-INVALID-REWARD-AMOUNT u113)
(define-constant ERR-MAX-REPORTS-EXCEEDED u114)
(define-constant ERR-INVALID-PROOF-CIRCUIT u115)
(define-constant ERR-INVALID-AGGREGATE-TYPE u116)
(define-constant ERR-INVALID-STATUS u117)
(define-constant ERR-INVALID-OWNER u118)
(define-constant ERR-INVALID-UPDATE-PARAM u119)
(define-constant ERR-UPDATE-NOT-ALLOWED u120)
(define-constant CONTRACT-OWNER tx-sender)

(define-data-var next-report-id uint u0)
(define-data-var max-reports uint u10000)
(define-data-var submission-fee uint u100)
(define-data-var authority-contract (optional principal) none)
(define-data-var proof-expiry uint u144)
(define-data-var reward-amount uint u10)
(define-data-var aggregate-type (string-ascii 20) "sum")
(define-data-var contract-status bool true)

(define-map YieldReports
  { farmer-id: principal, report-id: uint }
  { proof-hash: (buff 32), region: uint, timestamp: uint, status: bool }
)

(define-map ReportsByRegion
  uint
  { total-reports: uint, aggregate-value: uint }
)

(define-map ReportUpdates
  uint
  { update-proof-hash: (buff 32), update-timestamp: uint, updater: principal }
)

(define-read-only (get-report (farmer principal) (report-id uint))
  (map-get? YieldReports { farmer-id: farmer, report-id: report-id })
)

(define-read-only (get-reports-by-region (region uint))
  (map-get? ReportsByRegion region)
)

(define-read-only (get-report-update (report-id uint))
  (map-get? ReportUpdates report-id)
)

(define-read-only (get-next-report-id)
  (ok (var-get next-report-id))
)

(define-read-only (get-max-reports)
  (ok (var-get max-reports))
)

(define-read-only (get-submission-fee)
  (ok (var-get submission-fee))
)

(define-read-only (get-authority-contract)
  (ok (var-get authority-contract))
)

(define-read-only (get-proof-expiry)
  (ok (var-get proof-expiry))
)

(define-read-only (get-reward-amount)
  (ok (var-get reward-amount))
)

(define-read-only (get-aggregate-type)
  (ok (var-get aggregate-type))
)

(define-read-only (get-contract-status)
  (ok (var-get contract-status))
)

(define-private (validate-region (region uint))
  (if (and (> region u0) (<= region u1000))
      (ok true)
      (err ERR-INVALID-REGION))
)

(define-private (validate-proof-hash (hash (buff 32)))
  (if (is-eq (len hash) u32)
      (ok true)
      (err ERR-INVALID-PROOF-HASH))
)

(define-private (validate-timestamp (ts uint))
  (if (and (>= ts block-height) (<= ts (+ block-height (var-get proof-expiry))))
      (ok true)
      (err ERR-PROOF-EXPIRED))
)

(define-private (validate-report-id (id uint))
  (if (< id (var-get next-report-id))
      (ok true)
      (err ERR-INVALID-REPORT-ID))
)

(define-private (validate-proof-length (proof (buff 32)))
  (if (is-eq (len proof) u32)
      (ok true)
      (err ERR-INVALID-PROOF-LENGTH))
)

(define-private (validate-reward-amount (amount uint))
  (if (> amount u0)
      (ok true)
      (err ERR-INVALID-REWARD-AMOUNT))
)

(define-private (validate-aggregate-type (atype (string-ascii 20)))
  (if (or (is-eq atype "sum") (is-eq atype "average") (is-eq atype "median"))
      (ok true)
      (err ERR-INVALID-AGGREGATE-TYPE))
)

(define-private (validate-status (status bool))
  (ok true)
)

(define-private (validate-owner (owner principal))
  (if (is-eq owner tx-sender)
      (ok true)
      (err ERR-INVALID-OWNER))
)

(define-private (validate-update-param (param uint))
  (if (> param u0)
      (ok true)
      (err ERR-INVALID-UPDATE-PARAM))
)

(define-public (set-authority-contract (contract-principal principal))
  (begin
    (asserts! (is-eq tx-sender CONTRACT-OWNER) (err ERR-NOT-AUTHORIZED))
    (asserts! (is-none (var-get authority-contract)) (err ERR-AUTHORITY-NOT-VERIFIED))
    (var-set authority-contract (some contract-principal))
    (ok true)
  )
)

(define-public (set-max-reports (new-max uint))
  (begin
    (asserts! (is-eq tx-sender CONTRACT-OWNER) (err ERR-NOT-AUTHORIZED))
    (try! (validate-update-param new-max))
    (var-set max-reports new-max)
    (ok true)
  )
)

(define-public (set-submission-fee (new-fee uint))
  (begin
    (asserts! (is-eq tx-sender CONTRACT-OWNER) (err ERR-NOT-AUTHORIZED))
    (try! (validate-update-param new-fee))
    (var-set submission-fee new-fee)
    (ok true)
  )
)

(define-public (set-proof-expiry (new-expiry uint))
  (begin
    (asserts! (is-eq tx-sender CONTRACT-OWNER) (err ERR-NOT-AUTHORIZED))
    (try! (validate-update-param new-expiry))
    (var-set proof-expiry new-expiry)
    (ok true)
  )
)

(define-public (set-reward-amount (new-amount uint))
  (begin
    (asserts! (is-eq tx-sender CONTRACT-OWNER) (err ERR-NOT-AUTHORIZED))
    (try! (validate-reward-amount new-amount))
    (var-set reward-amount new-amount)
    (ok true)
  )
)

(define-public (set-aggregate-type (new-type (string-ascii 20)))
  (begin
    (asserts! (is-eq tx-sender CONTRACT-OWNER) (err ERR-NOT-AUTHORIZED))
    (try! (validate-aggregate-type new-type))
    (var-set aggregate-type new-type)
    (ok true)
  )
)

(define-public (set-contract-status (new-status bool))
  (begin
    (asserts! (is-eq tx-sender CONTRACT-OWNER) (err ERR-NOT-AUTHORIZED))
    (try! (validate-status new-status))
    (var-set contract-status new-status)
    (ok true)
  )
)

(define-public (submit-yield-report (proof (buff 32)) (region uint))
  (let
    (
      (farmer tx-sender)
      (report-id (var-get next-report-id))
      (current-time block-height)
      (authority (var-get authority-contract))
    )
    (asserts! (var-get contract-status) (err ERR-INVALID-STATUS))
    (asserts! (< report-id (var-get max-reports)) (err ERR-MAX-REPORTS-EXCEEDED))
    (asserts! (is-some (contract-call? .FarmerRegistry get-farmer farmer)) ERR-NOT-REGISTERED)
    (asserts! (is-none (map-get? YieldReports { farmer-id: farmer, report-id: report-id })) ERR-DUPLICATE-SUBMISSION)
    (try! (validate-proof-hash proof))
    (try! (validate-region region))
    (try! (validate-timestamp current-time))
    (try! (validate-proof-length proof))
    (try! (contract-call? .ZKVerifier verify-proof proof))
    (let ((authority-recipient (unwrap! authority (err ERR-AUTHORITY-NOT-VERIFIED))))
      (try! (stx-transfer? (var-get submission-fee) tx-sender authority-recipient))
    )
    (map-insert YieldReports
      { farmer-id: farmer, report-id: report-id }
      { proof-hash: proof, region: region, timestamp: current-time, status: true }
    )
    (let ((region-data (default-to { total-reports: u0, aggregate-value: u0 } (map-get? ReportsByRegion region))))
      (map-set ReportsByRegion region
        { total-reports: (+ (get total-reports region-data) u1), aggregate-value: (+ (get aggregate-value region-data) u1) }
      )
    )
    (try! (contract-call? .YieldAggregator update-aggregate region proof))
    (try! (contract-call? .IncentiveToken mint farmer (var-get reward-amount)))
    (var-set next-report-id (+ report-id u1))
    (print { event: "report-submitted", id: report-id, farmer: farmer })
    (ok report-id)
  )
)

(define-public (update-report (report-id uint) (new-proof (buff 32)))
  (let ((report (map-get? YieldReports { farmer-id: tx-sender, report-id: report-id })))
    (match report
      r
        (begin
          (try! (validate-owner tx-sender))
          (try! (validate-proof-hash new-proof))
          (try! (validate-proof-length new-proof))
          (try! (contract-call? .ZKVerifier verify-proof new-proof))
          (map-set YieldReports { farmer-id: tx-sender, report-id: report-id }
            {
              proof-hash: new-proof,
              region: (get region r),
              timestamp: block-height,
              status: (get status r)
            }
          )
          (map-set ReportUpdates report-id
            {
              update-proof-hash: new-proof,
              update-timestamp: block-height,
              updater: tx-sender
            }
          )
          (print { event: "report-updated", id: report-id })
          (ok true)
        )
      (err ERR-INVALID-REPORT-ID)
    )
  )
)

(define-public (toggle-report-status (farmer principal) (report-id uint) (new-status bool))
  (begin
    (asserts! (is-eq tx-sender CONTRACT-OWNER) (err ERR-NOT-AUTHORIZED))
    (try! (validate-report-id report-id))
    (try! (validate-status new-status))
    (let ((report (map-get? YieldReports { farmer-id: farmer, report-id: report-id })))
      (match report
        r
          (begin
            (map-set YieldReports { farmer-id: farmer, report-id: report-id }
              {
                proof-hash: (get proof-hash r),
                region: (get region r),
                timestamp: (get timestamp r),
                status: new-status
              }
            )
            (print { event: "status-toggled", id: report-id, new-status: new-status })
            (ok true)
          )
        (err ERR-INVALID-REPORT-ID)
      )
    )
  )
)