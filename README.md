# nin-center-checker

Holds exactly one file that matters: `checker.js` — the Nigerian passport
readiness checker served at https://www.nin.center/nigerian-passport/.

A cron job on the nin.center hosting account downloads this file hourly and
copies it into the site's `nigerian-passport/` folder. Nothing else is read
from this repository. The file is already public on the website, which is why
this repository is public: the server needs no credential to fetch it.

Fee data inside the file is re-checked weekly against the official sources
(NIS, Nigeria High Commission Ottawa, and the other missions). A new commit
here means a fee changed or became officially verifiable.
