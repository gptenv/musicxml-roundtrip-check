# MusicXML Round-Trip Check

[![x402 Doctor trust](https://x402-doctor.fizzl.eu/badge.svg?url=https%3A%2F%2Fmusicxml-roundtrip-check.defcronyke.workers.dev%2Fv1%2Fcompare)](https://x402-doctor.fizzl.eu/trust?url=https%3A%2F%2Fmusicxml-roundtrip-check.defcronyke.workers.dev%2Fv1%2Fcompare)

Compare two partwise MusicXML scores for note, rest, timing, voice, staff, tie, repeat, traditional key signature, and explicit key cancellation differences. The service compares supplied score text; it does not render notation or store submitted scores.

The API at `/v1/compare` costs 0.04 USDC on Base via x402 V2. `/payments` lists ETH/EVM, Bitcoin, PayPal, and Interac e-Transfer arrangements. Manual transfers require a confirmed chain, asset, and amount before payment and are not automatically credited to API requests.

On December 6, 2026, x402 Doctor’s automated weekly spot-buy paid 0.04 USDC for a MusicXML comparison and marked the response delivered (HTTP 200). See the [public sample report](https://github.com/Fizzl13/x402-doctor/blob/3589ccf8dc7def53ea69cc4f4f319bb6b19a63ae/latest.json) and [Base transaction](https://basescan.org/tx/0x77158b82539ac329108e99194536f46acba901e606b42fcdb1e8b50bdc174e1c).

Stripe checkout is not configured. Connect the SaladFinder Stripe account and add an appropriate secret before offering Stripe checkout.

## Local development

Run `npm ci`, `npm test`, and `npm run build`. The repository includes the score and PDF samples served by the deployed Worker. The Worker source was recovered from Cloudflare’s source map before this maintenance update because no matching local checkout or GitHub repository existed.
