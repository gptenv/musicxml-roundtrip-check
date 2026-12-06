# MusicXML Round-Trip Check

[![x402 Doctor trust](https://x402-doctor.fizzl.eu/badge.svg?url=https%3A%2F%2Fmusicxml-roundtrip-check.defcronyke.workers.dev%2Fv1%2Fcompare)](https://x402-doctor.fizzl.eu/trust?url=https%3A%2F%2Fmusicxml-roundtrip-check.defcronyke.workers.dev%2Fv1%2Fcompare)

Compare two partwise MusicXML scores for note, rest, timing, voice, staff, tie, repeat, traditional key signature, and explicit key cancellation differences. The service compares supplied score text; it does not render notation or store submitted scores.

The API at `/v1/compare` costs 0.04 USDC on Base via x402 V2. `/payments` lists ETH/EVM, Bitcoin, PayPal, and Interac e-Transfer arrangements. Manual transfers require a confirmed chain, asset, and amount before payment and are not automatically credited to API requests.

Stripe checkout is not configured. Connect the SaladFinder Stripe account and add an appropriate secret before offering Stripe checkout.

## Local development

Run `npm ci`, `npm test`, and `npm run build`. The repository includes the score and PDF samples served by the deployed Worker. The Worker source was recovered from Cloudflare’s source map before this maintenance update because no matching local checkout or GitHub repository existed.
