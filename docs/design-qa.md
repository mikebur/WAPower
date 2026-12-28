# WA Power Accountability visual review

These historical notes cover earlier designs, including the four-action layout. The [current guide](../README.md) describes the five actions.

## Offline review, version 11

The review used the locally generated WA-Power-Review-v11.html file. The three supplied images guided the desktop landing page, the mobile rate-case draft and the desktop editor. The comparison used the local production build and the standalone review on the Mac.

## Desktop

The centered glass form, power and leaf mark, reading controls, storm comparison, green action button and horizontal progress tracker were checked at 1440 × 900 and the landing page at 2048 × 1152. The four actions use two columns. A checkmark changed the count to one of four, and clearing it reset the count.

The first editor layout put several choices ahead of the body. The revised 1440 × 900 view shows the subject and body on the left, with the UTC recipient and separate legislator contacts on the right. The current subject expands to show alternatives and editing controls.

## Phone

In the first 390 × 844 large-text view a sender field shared a row with a disclosure. The revised enlarged view stacks the fields. The phone editor now keeps the closed comment status visible and puts the rate proposal and reply guidance in expandable sections. The page and editor fit the 390-pixel viewport without horizontal scrolling. A separate check at 360 pixels confirmed the enlarged landing page fits.

## Design choices

Manual lookup remains the default. The offline sample picker is under Sample address. The application retains the prior research, deadline and privacy disclosures. The design uses initials for officials and a locally bundled forest photo. Text size and contrast apply for the current visit. The review excludes simulated phone and browser controls.

The focused browser check verified the sample lookup, four actions, editor, optional clean energy text and references, subject changes, sharing menu, facts and community impact. No emails were sent.

final result: passed

## December 27 • Glass design and mobile Instructions

Compared the built interface with the three supplied desktop and phone references. The first image guided the centered heading, forest backdrop, raised navigation, form and connected progress markers. The mobile editor uses the second image’s amber docket badge and full-width controls. The third image informed the desktop message and recipient columns, dark tone selector and raised contact rows.

### Findings and corrections

- P1. The Instructions link disappeared when the menu collapsed. The link now sits next to the brand outside the menu. At 390 × 844 its target measured 129 × 44 CSS pixels. At 320 pixels with large text it measured 114 × 44. Both fit without horizontal scrolling. Opening the guide worked with the menu closed and open. Escape returned focus to the link.
- P2. The first phone view cut off the main action. A paired row for collapsed optional sections and shorter vertical gaps now keep the complete Find My Officials button visible at 390 × 844. The narrower and enlarged layouts keep a single column for those sections.
- P2. Faint text showed through the draft overlay. Increasing the blur to 15 pixels preserved the forest colors and removed readable background text. The opaque high contrast view uses solid surfaces and visible borders.

### Visual and interaction checks

Browser screenshots at 1440 × 900 and phone widths of 390 and 320 confirmed the navy heading hierarchy, pale edges, rounded fields, emerald primary controls, slate copy buttons and line icons. The existing Cascades image and official initials remain in place. The actual docket status, message text and privacy disclosures were retained.

A public Redmond City Hall address returned legislative district 48 and King County Council district 6. The editor, sharing options and direct UTC draft entry were checked without sending. The optional clean energy checkbox started clear and selecting it updated the suggested subject. The type check, production build and whitespace check passed.

final result: passed
