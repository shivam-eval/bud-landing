# mybud.life

Landing page and legal documents for **Bud**, nutrition tracking and diet
planning on WhatsApp.

Static, no build step. Netlify publishes the repo root and autodeploys on every
push to `main`.

```
index.html                    the page (single file, inline CSS/JS)
assessment.html               the health assessment, one question per screen -> /assessment
privacy.html                  privacy policy      -> /privacy
terms.html                    terms of service    -> /terms
blog/index.html               the blog            -> /blog
blog/calorie-calculator.html  targets method + calculator -> /blog/calorie-calculator
blog/bmi-calculator.html      BMI method + calculator     -> /blog/bmi-calculator
blog/high-protein-vegetarian-foods-india.html  vegetarian protein guide -> /blog/high-protein-vegetarian-foods-india
blog/blog.css, blog/calc.js   shared by the blog pages
px.js                         the Meta Pixel: its id and every rule about what Meta may receive
_redirects                    clean URLs (200 rewrites, so the address bar keeps /privacy)
favicon.svg                   wordmark
robots.txt                    indexable
llms.txt                      summary for AI assistants and answer engines
sitemap.xml
```

## The Meta Pixel sends no health information

`px.js` (2026-12-07) loads Meta's pixel on the home page, the assessment, the
report and the blog, so Instagram ads can be aimed at people who start the
assessment. Meta's terms forbid health information in any form, so the pages
only ever call `budTrack` with four standard event names (ViewContent, Lead,
CompleteRegistration, Purchase) and, on a Purchase, the amount and currency -
never an answer, a name or a number. Automatic events are off (the answer
options are buttons, and the pixel records tapped buttons' text by default).
It stays off anywhere but mybud.life, while `PIXEL_ID` is empty, and for an
existing Bud user who came from their WhatsApp link. Bud's server sends the
same Lead, CompleteRegistration and Purchase with the phone hashed, under the
same event ids, so Meta counts each once (`app/services/meta_capi.py` in the
backend repo). Add nothing to an event without reading that file's rules.

## The report's scores

`report.html` works the report out in the browser, by rules; nothing on the
server recomputes it. Each of six areas starts at 100 and loses points for
linked answers, and since 2026-12-09 what somebody reports also holds its area
down: a symptom, one diagnosed condition, one known deficiency or a BMI out of
range is Fair at best, and sleep under 7 hours, two gut problems, two
conditions or a BMI of 30+, and two known deficiencies are Needs attention. The
overall score is 40% the weakest area and 60% the average, so one bad area
cannot hide. "What you told us" repeats their symptoms, sleep and conditions
ahead of the nutrient cards. Before this, a tired user sleeping 5-6 hours was
told Sleep was Good and "Nothing stands out", and 29 of 32 test profiles -
diabetes and a BMI of 32 among them - read "Strong foundation".

BMI bands follow the country picked in the assessment (2026-12-09): WHO's Asian
ones in India (overweight from 23, obese from 25), WHO's international ones
elsewhere (overweight from 25, obese from 30) - in the assessment's BMI box and
in the report. Both tables are copies of `body.BMI_BANDS` and
`body.BMI_BANDS_WHO` in the backend, which checks the assessment's copy. The
blog calculators ask no country, so they have an "India / Outside India" switch
(starting on India) that picks between the method block's `bmi_bands` and
`bmi_bands_who`; it changes the BMI band, the scale and the healthy range,
never the calorie targets.

## The calculators must give the bot's numbers

Weight can be typed in kg or lb (2026-12-09); the formulas always get
kilograms. Switching height to ft/in also switches an empty weight box to lb,
because a US visitor once typed pounds into the kg box and read "Obese class 3".

The two blog calculators compute in the browser from a JSON block on each page
(`<script type="application/json" id="bud-method">`), which is a copy of
`body.METHOD` in the backend repo - the code that works out the numbers a user
is shown on WhatsApp, and whose "View sources" buttons open these pages. The
backend's `tests/test_method_on_website.py` fetches both live pages and fails
if that block differs from `body.METHOD`. **Change a constant in the backend
and in these pages together**, and deploy this repo first: the bot links here.

## Why the legal pages live here

They are public documents users read, so they belong on the website rather than
behind the API. `/privacy` and `/terms` on this domain are the URLs given to
Google for OAuth verification, so **they must stay reachable, publicly and
without a login** — a 404 there fails the review.

The clean URLs are `200` rewrites, not `301` redirects, so the address bar keeps
showing `/privacy`. That matters because it is the exact URL registered with
Google.

## The claims in these documents are tested against the backend

`privacy.html` makes factual promises — Bud cannot read email, no Drive access,
90-day conversation retention, deletion on request. The backend repo
(`voice-eval/bud`) has `tests/test_policy_claims.py`, which asserts each of
those against what the code actually does, and its CI fetches the live pages
from this site.

**So if you edit a factual claim here, the backend's tests are what catch a
contradiction.** Do not weaken a claim to match the code; change the code, or
fix the claim deliberately and update the test.

## History

Extracted from `english-landing/bud/`, which served the placeholder at
`bud.voiceeval.com`. That domain is retired; this repo serves `mybud.life`.
