# Krobbi --- Complete Platform Product & Technical Specification

**Document:** `krobbi.md`\
**Product:** Krobbi\
**Document type:** Product requirements, business specification, UX
blueprint, technical architecture and implementation roadmap\
**Version:** 1.0\
**Status:** Proposed foundation for product planning and development\
**Primary business model:** Curated discovery storefront with outbound
purchase links to external retailers and publishing platforms

------------------------------------------------------------------------

# 1. Executive Summary

Krobbi is a digital storefront and discovery platform for books and
paper-based products. It helps readers, learners, teachers, parents,
creators and stationery enthusiasts discover ebooks, audiobooks,
workbooks, activity books, journals, planners, notebooks and related
publishing products.

Krobbi is not initially intended to process customer payments or deliver
purchased ebooks. Instead, each product listing directs customers to an
external retailer or provider---such as Amazon, Kindle, Kobo or another
approved seller---where the customer reviews the offer and completes the
purchase.

This distinction must shape the whole product architecture. Krobbi owns
the discovery experience, catalog, editorial content, product metadata,
publisher relationships, outbound links, search engine presence and
performance analytics. The external provider owns the transaction,
checkout, payment processing, order confirmation, refunds and (where
applicable) digital delivery.

Krobbi should feel like a trusted specialist bookstore rather than a
generic link directory. Its value comes from a well-organized catalog,
high-quality product pages, useful previews, strong search and
filtering, carefully curated collections, transparent retailer links and
a consistent visual identity.

## 1.1 Product vision

Build a polished online destination where people can find the right book
or notebook, understand what makes it useful, compare available formats
and continue to a trusted provider to purchase it.

## 1.2 Core promise

**Discover better books and notebooks. Choose the right format. Buy from
a trusted provider.**

## 1.3 What Krobbi is---and is not

  -----------------------------------------------------------------------
  Krobbi does                         Krobbi does not initially do
  ----------------------------------- -----------------------------------
  Display and organize product        Process customer card payments
  listings                            

  Publish product descriptions and    Operate its own checkout
  previews                            

  Link to Amazon, Kobo and other      Claim to own external retailer
  providers                           inventory

  Curate books, notebooks and         Fulfil physical notebook orders
  collections                         

  Maintain author, publisher and      Issue retailer receipts or invoices
  category pages                      

  Measure outbound clicks and         Confirm that an external purchase
  discovery activity                  occurred unless a provider reports
                                      it

  Publish editorial guides and        Host or distribute copyrighted full
  recommendations                     books without permission
  -----------------------------------------------------------------------

## 1.4 Strategic principles

1.  **Discovery first:** Search, categories, filters and recommendations
    must make the catalog easy to explore.
2.  **Honest product information:** Clearly distinguish ebook,
    audiobook, paperback, hardcover, spiral notebook and other formats.
3.  **External purchase transparency:** Every purchase action must
    identify the destination provider.
4.  **Publisher-friendly:** Support independent publishers and creators
    with structured profiles and catalog management.
5.  **Mobile-first:** Product discovery and outbound purchase links must
    work exceptionally well on phones.
6.  **Search-engine ready:** Every important product, category, author
    and editorial page should have a clear indexable URL.
7.  **Scalable catalog:** Data structures must support thousands of
    products and multiple retailers without redesign.
8.  **Rights-aware:** Only publish covers, previews, descriptions and
    other content that Krobbi has permission or a lawful basis to use.

------------------------------------------------------------------------

# 2. Business Model and Operating Boundaries

## 2.1 Primary business model: outbound retail referrals

A customer visits Krobbi, discovers a product and selects a retailer
link. The customer then completes the transaction on the retailer's
website or app.

The customer journey is:

1.  A visitor arrives from search, social media, an advertisement, a
    publisher link or direct traffic.
2.  The visitor browses a category, searches for a title or opens a
    curated collection.
3.  The visitor opens a product detail page.
4.  The page explains the product, format, audience, language, contents
    and available editions.
5.  The visitor selects an available provider, such as Amazon or Kobo.
6.  Krobbi records an outbound click, subject to consent and applicable
    privacy requirements.
7.  The visitor is redirected to the provider's product page.
8.  The provider handles checkout, payment, fulfilment, downloads,
    shipping, refunds and customer service.
9.  If the provider offers an approved affiliate or referral reporting
    program, Krobbi may receive a commission on eligible purchases.

**Important:** An outbound click is not a confirmed sale. Krobbi must
not display a purchase confirmation or revenue figure based only on a
click. Confirmed sales can only be reported when a provider supplies
reliable transaction or commission reporting and the applicable program
permits that use.

## 2.2 Potential revenue streams

  -----------------------------------------------------------------------
  Revenue stream          How it works            Initial priority
  ----------------------- ----------------------- -----------------------
  Affiliate commissions   Eligible purchases      High
                          through approved        
                          tracked links           

  Sponsored placements    Clearly labeled paid    Medium
                          product or collection   
                          placement               

  Publisher promotion     Paid editorial or       Medium
  packages                promotional services    
                          for publishers          

  Featured collections    Sponsored category or   Medium
                          seasonal collection     
                          placements              

  Advertising             Carefully selected      Low initially
                          display advertising     

  Publisher subscriptions Optional tools,         Later
                          enhanced profiles or    
                          analytics               

  Direct sales            Krobbi becomes a seller Future, separate
                          of selected products    business model
  -----------------------------------------------------------------------

Do not assume that every retailer offers an affiliate program in every
country. Each program has its own eligibility, disclosure, link-format,
content and reporting requirements. Verify terms before implementation.

## 2.3 Affiliate and retailer compliance

Krobbi should:

-   Clearly disclose affiliate relationships near relevant purchase
    links and in a site-wide disclosure page.
-   Label sponsored placements as sponsored.
-   Follow the rules of each retailer and affiliate network.
-   Avoid misleading prices, availability claims, review counts or
    discount claims.
-   Avoid copying retailer descriptions or images unless the relevant
    terms allow it.
-   Use approved APIs, feeds or publisher-provided data where required.
-   Preserve required affiliate tracking parameters.
-   Avoid link cloaking or redirects if a provider prohibits them.
-   Never imply that Krobbi is Amazon, Kobo or an official partner
    unless a formal relationship exists.
-   Provide a clear privacy and cookie notice.
-   Keep a record of the source and permission basis for product assets.

Suggested disclosure wording (review with appropriate legal guidance
before launch):

> Krobbi may earn a commission when you purchase through certain
> retailer links. This does not change the price you pay. Retailers
> handle purchases, payments, delivery and returns.

The exact wording and placement must satisfy the rules of each program
and the laws applicable to Krobbi's operating markets.

## 2.4 External-provider responsibility

The product detail page should state that the customer will leave Krobbi
to complete the purchase. The retailer is responsible for its own price,
stock, checkout, payment, shipping, ebook delivery, DRM, refunds and
customer support.

Krobbi should not collect payment-card details or ask users for retailer
passwords.

------------------------------------------------------------------------

# 3. Target Audiences and Use Cases

## 3.1 Readers and learners

People looking for language-learning ebooks, educational resources,
fiction, nonfiction, reference books, audiobooks and reading
recommendations.

Their needs: - Search by title, topic, author, language and level. -
Understand the target audience and learning level. - See sample pages or
a legitimate preview where available. - Identify the correct ebook or
audio edition. - Continue to a retailer with confidence.

## 3.2 Notebook and stationery buyers

People looking for notebooks, journals, planners, sketchbooks, logbooks,
activity books and writing practice books.

Their needs: - See a clear front-cover image. - Understand trim size,
page count, paper type, binding and interior style. - Identify whether a
product is lined, dotted, blank, grid, guided or activity-based. -
Compare editions and retailers. - Understand whether the product is
physical or digital.

## 3.3 Parents and teachers

People looking for children's books, educational activities, classroom
resources, handwriting practice, language learning and age-appropriate
reading.

Their needs: - Filter by age range, school level, subject and
language. - Understand educational purpose and skills covered. - Browse
curated lists. - Find suitable formats and providers.

## 3.4 Independent authors and publishers

Creators who want their books and notebooks discovered by more readers.

Their needs: - A public publisher or author profile. - Structured
product listings. - Links to legitimate retailer pages. - Clear product
status and metadata. - Optional promotional opportunities. - A method to
request corrections or claim a listing.

## 3.5 Krobbi administrators and editors

Internal operators responsible for catalog quality, editorial content,
provider links, publisher verification, moderation, analytics and
platform configuration.

------------------------------------------------------------------------

# 4. Product Scope

## 4.1 Launch scope: essential capabilities

The first production release should include:

-   Responsive public website.
-   Homepage with featured products and curated collections.
-   Product catalog and product detail pages.
-   Search, categories and filters.
-   Product format and retailer/provider options.
-   External purchase links.
-   Editorial pages and buying guides.
-   Publisher and author profiles.
-   Admin authentication and role-based permissions.
-   Product, category, collection and provider management.
-   Outbound-click tracking.
-   SEO metadata, sitemap and structured data.
-   Privacy, cookie, affiliate disclosure and contact pages.
-   Basic analytics and error monitoring.

## 4.2 Later capabilities

After the core storefront is stable:

-   Publisher self-service accounts.
-   Publisher product submission workflow.
-   Saved products and reading lists.
-   User accounts and personalized recommendations.
-   Product comparison.
-   Newsletter and alerts.
-   Advanced editorial workflows.
-   More retailer integrations.
-   Approved affiliate conversion reporting.
-   Multilingual interface and localized catalogs.
-   Sponsored campaign management.
-   Publisher dashboards.

## 4.3 Explicitly out of scope for the initial version

Unless separately approved, do not build:

-   A shopping cart.
-   Krobbi payment processing.
-   Krobbi order management.
-   Krobbi ebook downloads.
-   Krobbi DRM.
-   Shipping and inventory fulfilment.
-   A customer refund system.
-   A marketplace payout system.
-   User-uploaded copyrighted book files.
-   Unverified retailer price synchronization.

These features would materially change the legal, operational and
technical responsibilities of the business.

------------------------------------------------------------------------

# 5. Information Architecture and Main Navigation

## 5.1 Recommended top-level navigation

-   Home
-   Ebooks
-   Audiobooks
-   Notebooks
-   Journals & Planners
-   Workbooks & Activities
-   Categories
-   Publishers
-   Authors
-   Collections
-   Blog / Guides
-   About

The navigation should remain compact on mobile, with a menu drawer and a
highly visible search entry.

## 5.2 Suggested URL structure

Use readable, stable, lowercase slugs.

  Page                   Suggested URL
  ---------------------- --------------------------------------------------
  Homepage               `/`
  All products           `/catalog`
  Ebooks                 `/ebooks`
  Audiobooks             `/audiobooks`
  Notebooks              `/notebooks`
  Journals               `/journals`
  Workbooks              `/workbooks`
  Product detail         `/products/complete-spanish-intermediate`
  Category               `/categories/language-learning`
  Publisher              `/publishers/bifti-publisher`
  Author                 `/authors/author-name`
  Collection             `/collections/best-language-learning-books`
  Editorial guide        `/guides/how-to-choose-a-language-learning-book`
  About                  `/about`
  Affiliate disclosure   `/affiliate-disclosure`
  Privacy                `/privacy`
  Terms                  `/terms`
  Contact                `/contact`

Avoid changing product slugs unnecessarily. When a slug must change,
create a permanent redirect from the old URL.

## 5.3 Navigation rules

-   Do not make every category a top-level menu item.
-   Use a category landing page for deeper exploration.
-   Keep search available across the site.
-   Make breadcrumbs visible on product, category, author and publisher
    pages.
-   Keep the primary purchase-provider action easy to identify.
-   Use descriptive link labels, not vague labels such as "Click here".

------------------------------------------------------------------------

# 6. Homepage Requirements

The homepage should communicate what Krobbi offers within a few seconds.

## 6.1 Header

Include: - Krobbi logo and brand mark. - Primary navigation. - Search
field or search icon. - Optional account icon when accounts exist. -
Mobile navigation control.

The header should be lightweight, sticky only if it improves usability,
and should not consume too much vertical space on mobile.

## 6.2 Hero section

Recommended content: - Clear headline explaining book and notebook
discovery. - Short supporting description. - Primary action: Explore
books. - Secondary action: Discover notebooks. - A restrained visual
composition featuring covers or selected collections.

Avoid unsupported claims such as "lowest prices" or "all books
available".

## 6.3 Featured discovery areas

Suggested homepage sections:

1.  Featured ebooks.
2.  Explore notebooks.
3.  Language learning.
4.  Children's books.
5.  Workbooks and activity books.
6.  Journals and planners.
7.  New and recently added.
8.  Editor's picks.
9.  Popular collections.
10. Featured publishers.
11. Latest guides and articles.
12. Newsletter signup.

Each section should be configurable from the admin panel. Do not
hardcode product IDs into the frontend.

## 6.4 Homepage product cards

Each card should show: - Cover or product image. - Product title. -
Author or publisher, if known. - Product type or format. - One short
descriptive line, where useful. - Optional editorial badge such as
"Editor's pick". - A link to the Krobbi product detail page.

Do not place a misleading "Buy now" button on a card if the action
merely opens a retailer without showing which provider will receive the
customer. Prefer "View book" or "Explore product" at card level.

------------------------------------------------------------------------

# 7. Catalog and Discovery

## 7.1 Catalog listing page

The catalog must support: - Grid and optional list layout. - Pagination
or accessible load-more behavior. - Sort controls. - Filters. - Result
count. - Empty-state messaging. - Loading state. - Error state. - Clear
filters action.

## 7.2 Search

Search should cover: - Product title. - Subtitle. - Author. -
Publisher. - ISBN and other identifiers. - Description and keywords. -
Category and subject. - Language. - Series name. - Product type.

Search should: - Tolerate minor spelling differences. - Support partial
matching. - Rank exact title matches highly. - Provide useful
empty-state suggestions. - Avoid exposing unpublished or rejected
listings. - Be fast on mobile networks.

Future enhancement: synonyms, typo tolerance, autocomplete and search
analytics.

## 7.3 Filters

Recommended filters depend on catalog type.

**Books and ebooks** - Format: ebook, audiobook, paperback, hardcover,
other. - Language. - Subject/category. - Author. - Publisher. - Reading
level. - Age range. - Publication year. - Series. - Availability of
preview.

**Notebooks and journals** - Product type. - Size / trim dimensions. -
Page count. - Interior: lined, dotted, grid, blank, guided, activity. -
Binding: paperback, hardcover, spiral, other. - Paper color, if
verified. - Intended use. - Age group. - Publisher or creator.

**General** - Newest. - Recently updated. - Editor's picks. -
Featured. - Alphabetical. - Relevance.

Do not offer filters that have no reliable data behind them. Hide or
disable unavailable filter values.

## 7.4 Collections

Collections are curated groups of products that can be created by
editors.

Examples: - Learn a New Language. - Beginner English Practice. - Spanish
Learning Essentials. - Creative Journaling. - Notebooks for Students. -
Children's Activity Books. - Gifts for Readers. - Independent Publisher
Discoveries.

A collection should include a title, slug, description, hero image, SEO
metadata, status, ordering and selected products.

------------------------------------------------------------------------

# 8. Product Detail Page

The product page is the most important conversion surface in Krobbi.

## 8.1 Required content

1.  Product title.
2.  Subtitle, if applicable.
3.  Cover or primary product image.
4.  Author, creator or editor.
5.  Publisher.
6.  Product type.
7.  Format / edition.
8.  Description.
9.  Key features.
10. Intended audience.
11. Language.
12. Category and subjects.
13. Publication date or year, if known.
14. ISBN or other identifier, if applicable.
15. Product specifications.
16. Preview or sample, when authorized.
17. Available external providers.
18. Related products.
19. Breadcrumb navigation.
20. Affiliate disclosure where relevant.

## 8.2 Product description layout

Recommended order:

-   Product identity and cover.
-   Title and subtitle.
-   Author / publisher information.
-   Short summary.
-   Main description.
-   What the reader or buyer will find inside.
-   Who the product is for.
-   Product specifications.
-   Available formats.
-   Retailer links.
-   Related products.

## 8.3 Product format must be explicit

A title can have several editions. Do not treat an ebook, audiobook and
paperback as the same purchasable item.

Model the conceptual work separately from its editions or formats where
possible.

Example:

**Complete Spanish --- Intermediate** - Kindle ebook --- Amazon - Kobo
ebook --- Kobo - Paperback --- Amazon - Audiobook --- approved audio
retailer, if available

Each edition should have its own provider URL and format-specific
metadata.

## 8.4 External provider buttons

Use provider-specific buttons or clearly labeled links, such as: - Read
on Amazon - Get it on Kobo - View paperback on Amazon - Listen on
\[provider name\]

The destination should be clear before the customer clicks.

Button requirements: - Open the correct external product page. - Use
safe external-link behavior. - Preserve approved tracking parameters. -
Record a click event without blocking navigation. - Show an unavailable
or disabled state when no valid link exists. - Never invent a provider
URL. - Avoid silently redirecting users through an unrelated
destination.

If multiple providers exist, show them in a clear list with the format
and provider name.

## 8.5 Price display policy

Krobbi should not display a price unless it has a reliable, current and
permitted source.

Possible approaches: - Do not show price; use "View current price at
Amazon". - Display a provider-supplied price with a timestamp and clear
source. - Use a permitted feed/API with refresh and expiry rules.

Never hardcode a price that can become stale. Currency, territory,
taxes, discounts and retailer availability can differ.

## 8.6 Product images and previews

-   Use high-resolution cover images with correct aspect ratios.
-   Generate thumbnails for performance.
-   Store image alt text.
-   Use lazy loading below the fold.
-   Preserve image attribution and rights information.
-   Do not reproduce full book interiors without permission.
-   Use only authorized sample pages or previews.
-   Avoid using retailer images in ways that violate retailer terms.

------------------------------------------------------------------------

# 9. Product Taxonomy and Metadata

A strong taxonomy makes search, navigation, SEO and recommendations more
useful.

## 9.1 Main product types

-   Ebook
-   Audiobook
-   Printed book
-   Notebook
-   Journal
-   Planner
-   Workbook
-   Activity book
-   Sketchbook
-   Logbook
-   Educational resource
-   Other publishing product

## 9.2 Book subjects

Possible categories: - Language Learning - Fiction - Nonfiction -
Education - Children's Books - Young Adult - Business - Technology -
Science - History - Biography - Personal Development - Arts and Design -
Travel - Reference - Religion and Philosophy, where appropriately
categorized and lawfully managed - Health and Wellness - Hobbies

Categories should be reviewed and consolidated as the catalog grows.
Avoid creating a separate category for every keyword.

## 9.3 Notebook subjects and uses

-   School and Study
-   Writing Practice
-   Daily Journaling
-   Productivity
-   Planning
-   Sketching
-   Creative Writing
-   Travel Journaling
-   Fitness and Habit Tracking
-   Business Notes
-   Children's Activities
-   Personal Organization

## 9.4 Metadata quality rules

-   Titles should match the edition being listed.
-   ISBNs must be validated where applicable.
-   Authors and publishers should link to canonical profile records.
-   Languages should use a consistent standard, preferably language
    codes.
-   Dimensions should use a consistent unit internally.
-   Page count should be numeric.
-   Publication dates should be stored in a consistent date format.
-   Unknown data should be null or omitted, not fabricated.
-   Distinguish verified facts from editorial descriptions.
-   Record who added or updated important metadata.

------------------------------------------------------------------------

# 10. Publisher and Author Profiles

## 10.1 Publisher profile

Each publisher profile can contain: - Publisher name. - Logo. - Short
description. - Long description. - Website. - Country or region, if
provided and appropriate. - Social links. - Contact or submission
link. - Verified status. - Published product list. - Featured
collections. - SEO title and description.

A profile must not imply official verification unless the publisher's
identity or control of the profile has been checked.

## 10.2 Author / creator profile

Fields: - Display name. - Biography. - Portrait or avatar, with
permission. - Website. - Social links. - Published products. - Related
series. - SEO metadata.

## 10.3 Claiming a profile

Future workflow: 1. A publisher requests profile ownership. 2. Admin
verifies the request using a business email, website control or another
reasonable method. 3. Admin approves, rejects or requests more
information. 4. Approved publisher receives restricted access to the
profile. 5. Changes to important product facts may require moderation.

Do not let an unverified user edit another publisher's public profile.

------------------------------------------------------------------------

# 11. User Experience and Design System

## 11.1 Visual direction

Krobbi should look like a modern independent bookstore and publishing
discovery brand.

Suggested qualities: - Clean and editorial. - Strong typography. -
Generous whitespace. - Clear product imagery. - Warm, welcoming
presentation. - Consistent spacing and card patterns. - Accessible
contrast. - Subtle interaction and motion.

Avoid: - Overcrowded product cards. - Excessive gradients and shadows. -
Too many competing accent colors. - Tiny text. - Misleading ratings or
popularity indicators. - Fake scarcity, fake stock counters or fake
reviews.

## 11.2 Design tokens

Create a centralized design system: - Brand colors. - Neutral colors. -
Typography scale. - Spacing scale. - Border radius. - Shadow levels. -
Button variants. - Form styles. - Card styles. - Responsive
breakpoints. - Focus and disabled states.

The actual Krobbi brand palette and logo should be confirmed before
final UI implementation. Do not assume that another Bifti product's
palette automatically applies to Krobbi.

## 11.3 Responsive behavior

Test at minimum: - Small mobile. - Large mobile. - Tablet portrait. -
Tablet landscape. - Laptop. - Desktop widescreen.

Requirements: - No horizontal overflow. - Readable product titles. -
Touch-friendly controls. - Search usable with an on-screen keyboard. -
Provider links visible without excessive scrolling. - Product images
scaled without distortion. - Filter panel usable on mobile.

## 11.4 Accessibility

Target WCAG 2.2 AA as an engineering goal.

Include: - Keyboard navigation. - Visible focus. - Semantic headings. -
Accessible form labels. - Alt text for meaningful images. - Sufficient
contrast. - Accessible validation messages. - Reduced-motion support. -
Descriptive link names. - Screen-reader-friendly menus and dialogs.

------------------------------------------------------------------------

# 12. Admin Dashboard

The admin dashboard is essential because Krobbi is a catalog and
editorial business. Staff must be able to manage the platform without
editing code for ordinary content changes.

## 12.1 Dashboard overview

Display: - Total published products. - Draft products. - Pending
review. - Published collections. - Active publishers. - Outbound clicks
over selected period. - Top viewed products. - Top outbound-link
products. - Broken provider links. - Recently updated products. - Recent
moderation activity.

If affiliate conversions are not available, label metrics as clicks, not
sales.

## 12.2 Product management

Admins should be able to: - Create products. - Edit products. -
Duplicate a product. - Preview before publishing. - Save drafts. -
Schedule publication. - Publish and unpublish. - Archive products. - Add
and reorder images. - Add format editions. - Add provider links. - Edit
SEO fields. - Assign categories and tags. - Add authors and
publishers. - Review change history.

Use validation to prevent publication when essential fields are missing.

## 12.3 Product workflow

Recommended statuses: - Draft - Pending Review - Approved - Published -
Rejected - Archived

Workflow: 1. Editor creates a draft. 2. Required metadata and rights
information are entered. 3. Editor previews the public page. 4. Reviewer
checks accuracy, permissions and provider links. 5. Reviewer approves.
6. Product is published. 7. Product can later be updated, unpublished or
archived.

Small teams may combine editor and reviewer roles initially, but keep
the status model so moderation can be expanded later.

## 12.4 Category management

Admin capabilities: - Create category. - Edit title and description. -
Set parent category. - Set slug. - Upload category image. - Set SEO
title and description. - Reorder categories. - Publish or hide category.

Prevent circular parent-child relationships.

## 12.5 Collection management

Admin capabilities: - Create and edit collection. - Select products. -
Reorder products. - Add a hero image. - Add editorial introduction. -
Set start and end dates for seasonal collections. - Feature collection
on homepage. - Preview and publish.

## 12.6 Provider management

Admin capabilities: - Create provider record. - Set provider name and
website. - Configure allowed URL domains. - Add provider-specific link
guidance. - Mark provider active or inactive. - Record affiliate program
status. - Record whether price data is permitted. - Add notes about
program terms and review dates.

## 12.7 Link management

For each external link: - Provider. - Edition. - Destination URL. -
Country or territory, where relevant. - Affiliate status. - Tracking
configuration. - Active / inactive state. - Last checked date. - Last
known HTTP result, where safely available. - Link owner or source. -
Notes.

A link checker should be rate-limited and respect provider terms. Some
retailer pages block automated requests; a failed automated check must
not automatically mean the product is unavailable.

## 12.8 User and role management

Suggested roles: - Super Admin - Catalog Admin - Editor - Reviewer -
Publisher Manager - Analyst

Use least-privilege access. An editor should not automatically be able
to manage administrator accounts or security settings.

## 12.9 Audit log

Record: - User who performed the action. - Action type. - Affected
entity. - Timestamp. - Relevant before/after values for important
fields. - Request or trace ID where appropriate.

Do not store passwords, payment details or unnecessary sensitive data in
logs.

------------------------------------------------------------------------

# 13. Publisher Portal --- Future Module

A self-service publisher portal can reduce manual catalog work, but it
should be introduced only after the admin-managed catalog is stable.

## 13.1 Publisher capabilities

-   Register an account.
-   Verify email.
-   Request publisher profile access.
-   Submit a new product.
-   Edit permitted metadata.
-   Upload authorized cover artwork.
-   Add external retailer URLs.
-   View review status.
-   Request corrections.
-   View permitted listing analytics.

## 13.2 Submission workflow

1.  Publisher signs in.
2.  Publisher selects or requests a publisher profile.
3.  Publisher creates a product submission.
4.  System validates required fields and URLs.
5.  Submission enters Pending Review.
6.  Admin reviews metadata, rights declarations and links.
7.  Admin approves, requests changes or rejects.
8.  Approved listing is published.
9.  Publisher can view its public page.

## 13.3 Publisher permissions

Publishers must only manage: - Their own account. - Profiles they have
been approved to control. - Products they own or are authorized to
represent.

Publisher users must never be able to: - Publish without required
moderation. - Change another publisher's records. - Edit platform-wide
provider settings. - Access private analytics belonging to others. -
Change admin roles.

## 13.4 Rights declaration

A submission should ask the publisher to confirm that it is authorized
to submit the cover, description, preview and other supplied materials.
This declaration is not a substitute for an actual rights review where
one is necessary.

------------------------------------------------------------------------

# 14. Recommended Technical Architecture

The architecture should be simple enough to operate reliably and
flexible enough to support a large catalog.

## 14.1 Architecture overview

``` text
Visitor / Browser
       |
       v
Krobbi Web Frontend
       |
       v
Application API / Server
       |
       +---------------------+
       |                     |
       v                     v
Relational Database     Object Storage
(products, editions,    (covers, logos,
categories, links,      authorized previews)
publishers, users)
       |
       v
Background Jobs
(link checks, image
processing, sitemap,
scheduled publishing)
       |
       v
Analytics / Event Store

Product page
       |
       v
Outbound Link Service
       |
       v
Amazon / Kobo / Other External Provider
```

## 14.2 Suggested technology choices

Choose one coherent stack rather than introducing several overlapping
frameworks.

A practical option: - Frontend: Next.js with TypeScript. - UI: React
component system with accessible primitives. - Backend: Next.js server
routes or a separate API service. - Database: PostgreSQL. - ORM: Prisma
or Drizzle. - Authentication: established authentication library or
managed identity provider. - Object storage: S3-compatible storage. -
Image delivery: image optimization and CDN. - Background jobs: a queue
appropriate to the hosting environment. - Analytics: privacy-conscious
analytics plus first-party outbound-click events. - Error monitoring:
application and infrastructure monitoring. - Deployment: containerized
or managed deployment with staging and production environments.

Alternative backend choices can work, but the team should document why
it selects one. Do not run multiple backend frameworks without a clear
service boundary.

## 14.3 Frontend responsibilities

-   Render public pages.
-   Display product and category data.
-   Handle search and filters.
-   Render SEO metadata.
-   Provide accessible navigation.
-   Submit admin forms.
-   Call secure API endpoints.
-   Handle loading, error and empty states.
-   Track permitted interaction events.

## 14.4 Backend responsibilities

-   Validate all incoming data.
-   Enforce authentication and authorization.
-   Manage catalog records.
-   Manage provider and product links.
-   Generate safe outbound redirects.
-   Record outbound events.
-   Process image uploads.
-   Manage publication workflow.
-   Expose search and filtering endpoints.
-   Generate sitemap and feeds.
-   Maintain audit logs.

## 14.5 Database responsibilities

PostgreSQL should store structured catalog and operational data. Images
and large preview files should live in object storage, not as large
binary columns in the main relational database.

## 14.6 Environments

Maintain separate: - Local development. - Test / CI. - Staging. -
Production.

Each environment should have separate credentials, database and storage
configuration. Never use production credentials in local development.

------------------------------------------------------------------------

# 15. Database Design

The following is a logical model, not a final migration script. Exact
column types and constraints should be decided during implementation.

## 15.1 Core entities

### `users`

-   id
-   name
-   email
-   password_hash or external_identity_id
-   status
-   created_at
-   updated_at
-   last_login_at

Use a trusted authentication system. Never store plaintext passwords.

### `roles`

-   id
-   name
-   description

### `user_roles`

-   user_id
-   role_id

### `products`

Represents the conceptual product or work. - id - title - slug -
subtitle - short_description - full_description - product_type -
language_code - primary_category_id - publisher_id - primary_author_id -
audience - age_min - age_max - reading_level - publication_date -
status - featured - created_by - updated_by - created_at - updated_at -
published_at

### `product_editions`

Represents a distinct edition or format. - id - product_id -
edition_title - format - isbn - asin_or_external_identifier -
page_count - trim_width - trim_height - dimension_unit - binding -
interior_type - paper_type - audio_duration_seconds - publication_date -
language_code - status

Do not require every field for every format. For example, audio duration
belongs to an audiobook edition, while trim size belongs to a physical
edition.

### `product_images`

-   id
-   product_id
-   edition_id, nullable
-   storage_key
-   image_type
-   alt_text
-   sort_order
-   rights_source
-   rights_status
-   created_at

### `authors`

-   id
-   name
-   slug
-   biography
-   portrait_storage_key
-   website_url
-   status

### `product_authors`

-   product_id
-   author_id
-   contribution_role
-   sort_order

This supports multiple authors and different contributions.

### `publishers`

-   id
-   name
-   slug
-   description
-   logo_storage_key
-   website_url
-   country_code
-   verification_status
-   status
-   created_at
-   updated_at

### `categories`

-   id
-   name
-   slug
-   description
-   parent_id
-   image_storage_key
-   sort_order
-   status

### `product_categories`

-   product_id
-   category_id

Use a many-to-many relation because one product may belong to several
relevant categories.

### `tags`

-   id
-   name
-   slug

### `product_tags`

-   product_id
-   tag_id

### `providers`

-   id
-   name
-   slug
-   website_url
-   allowed_domains
-   affiliate_program_status
-   terms_reviewed_at
-   status

### `provider_links`

-   id
-   product_edition_id
-   provider_id
-   destination_url
-   territory_code
-   affiliate_enabled
-   tracking_reference
-   link_status
-   last_checked_at
-   last_check_result
-   source
-   created_at
-   updated_at

Use a URL validation service and a domain allowlist. Do not accept
arbitrary redirect destinations from public requests.

### `collections`

-   id
-   title
-   slug
-   description
-   hero_image_key
-   status
-   featured
-   starts_at
-   ends_at
-   seo_title
-   seo_description

### `collection_products`

-   collection_id
-   product_id
-   sort_order

### `editorial_articles`

-   id
-   title
-   slug
-   excerpt
-   body
-   author_user_id
-   hero_image_key
-   status
-   published_at
-   seo_title
-   seo_description

### `outbound_click_events`

-   id
-   product_id
-   edition_id
-   provider_id
-   provider_link_id
-   occurred_at
-   anonymous_session_id, if permitted
-   referrer_category
-   campaign_id, nullable
-   consent_state
-   event_id

Avoid storing full IP addresses or unnecessary personal identifiers.
Define retention and aggregation policies.

### `audit_logs`

-   id
-   actor_user_id
-   action
-   entity_type
-   entity_id
-   before_data
-   after_data
-   created_at

### `publisher_claims`

-   id
-   publisher_id
-   user_id
-   verification_method
-   status
-   reviewed_by
-   reviewed_at
-   created_at

### `newsletter_subscribers`

-   id
-   email
-   consent_status
-   consent_timestamp
-   source
-   unsubscribed_at

Store only the data needed for the newsletter, with consent and
unsubscribe handling.

## 15.2 Important database constraints

-   Unique product slug.
-   Unique category slug.
-   Unique publisher slug.
-   Unique author slug.
-   Unique provider slug.
-   Unique provider link per edition/provider/territory where
    appropriate.
-   Foreign keys for relationships.
-   Valid product status values.
-   Non-negative page counts and dimensions.
-   Valid age ranges.
-   Valid language and territory codes.
-   Indexed foreign keys and common search fields.
-   Created and updated timestamps.
-   Soft deletion only where it supports a defined operational
    requirement.

## 15.3 Recommended indexes

Examples: - `products(slug)` unique. -
`products(status, published_at)`. - `products(product_type, status)`. -
`products(publisher_id)`. - `product_editions(product_id, format)`. -
`provider_links(product_edition_id, provider_id, territory_code)`. -
`categories(parent_id, sort_order)`. -
`collection_products(collection_id, sort_order)`. -
`outbound_click_events(occurred_at, provider_id)`. - Full-text search
index across title, subtitle, description and selected metadata.

For larger catalogs, consider a dedicated search engine only when
PostgreSQL search no longer meets the performance or relevance
requirements.

------------------------------------------------------------------------

# 16. API Design

Use versioned, documented endpoints. The exact API style may be REST or
GraphQL; REST is sufficient for the initial platform.

## 16.1 Public endpoints

  Method   Endpoint                      Purpose
  -------- ----------------------------- -------------------------
  GET      `/api/v1/products`            List published products
  GET      `/api/v1/products/:slug`      Product detail
  GET      `/api/v1/categories`          List categories
  GET      `/api/v1/categories/:slug`    Category detail
  GET      `/api/v1/publishers/:slug`    Publisher profile
  GET      `/api/v1/authors/:slug`       Author profile
  GET      `/api/v1/collections`         Public collections
  GET      `/api/v1/collections/:slug`   Collection detail
  GET      `/api/v1/search`              Search catalog
  GET      `/api/v1/guides`              Editorial content

Public endpoints must return published, public data only.

## 16.2 Admin endpoints

Examples: - `POST /api/v1/admin/products` -
`PATCH /api/v1/admin/products/:id` -
`POST /api/v1/admin/products/:id/publish` -
`POST /api/v1/admin/products/:id/archive` -
`POST /api/v1/admin/provider-links` -
`PATCH /api/v1/admin/provider-links/:id` -
`POST /api/v1/admin/categories` - `POST /api/v1/admin/collections` -
`GET /api/v1/admin/analytics/overview`

Every admin endpoint must enforce permissions on the server. Hiding a
button in the frontend is not authorization.

## 16.3 Outbound link endpoint

A controlled route can record and redirect provider clicks:

`GET /go/:providerLinkId`

Expected behavior: 1. Receive an opaque provider-link identifier. 2.
Load the active link from the database. 3. Verify that the link belongs
to a published product and approved provider. 4. Validate the
destination against the provider's allowed domains. 5. Record an
outbound click event asynchronously or through a reliable lightweight
mechanism. 6. Redirect to the stored destination. 7. Return a safe
unavailable page if the link is invalid or inactive.

Security requirements: - Never accept an arbitrary `url` query parameter
as a redirect destination. - Prevent open-redirect vulnerabilities. - Do
not let users change the provider-link ID to access private data. -
Rate-limit suspicious traffic. - Preserve required affiliate
parameters. - Avoid blocking the redirect if analytics storage is
temporarily unavailable, while maintaining appropriate reliability and
abuse controls. - Use an appropriate redirect status and caching policy.

A direct external link may be preferable if a retailer or affiliate
program prohibits intermediary redirects. Provider rules take
precedence.

## 16.4 API response conventions

Use consistent: - HTTP status codes. - Error response structure. -
Pagination. - Sorting. - Filter naming. - Validation messages. - Request
IDs.

Do not return internal database details, secrets or stack traces to
public clients.

------------------------------------------------------------------------

# 17. Retailer and Affiliate Integrations

## 17.1 Provider abstraction

Do not hardwire Amazon or Kobo logic into product components. Create a
provider abstraction so additional retailers can be added without
rebuilding the product model.

A provider integration may support: - Provider identity. - Product URL
format. - Territory. - Affiliate tracking. - Product identifier. - Link
status. - Approved metadata source. - Price support, if permitted. -
Conversion reporting, if available.

## 17.2 Amazon

Potential role: - Kindle ebooks. - Paperback and hardcover books. -
Notebooks and journals. - Other physical publishing products.

Implementation rules: - Use approved affiliate links or permitted
product data mechanisms. - Follow current Amazon Associates and relevant
API terms. - Do not assume that a standard product URL can be converted
into a compliant affiliate link. - Do not scrape product pages for
prices, images or reviews. - Respect territory-specific product URLs and
affiliate rules. - Clearly disclose affiliate relationships.

## 17.3 Kobo

Potential role: - Kobo ebooks. - Kobo audiobooks where available. -
Relevant digital editions.

Implementation rules: - Use valid Kobo product URLs. - Use an approved
referral or affiliate arrangement where available. - Do not assume that
all books are available in all territories. - Do not claim a product is
available without a valid destination or reliable provider data. - Do
not scrape protected content or retailer metadata contrary to terms.

## 17.4 Other providers

The platform should be able to add providers such as: - Independent
bookstores. - Publisher-owned stores. - Approved audiobook retailers. -
Regional booksellers. - Other ebook retailers.

Only add providers that meet Krobbi's quality and trust standards.

## 17.5 Link health monitoring

Recommended link states: - Active - Needs Review - Broken -
Unavailable - Expired - Disabled

A scheduled job can review stored links where permitted. Do not
aggressively crawl retailers. Provide manual link verification and a
clear admin alert for links that need attention.

## 17.6 Territory and language

A product may have different links by country or region. Store territory
information explicitly.

Do not automatically redirect customers to a retailer based on inferred
location unless the behavior is transparent and can be overridden. A
simple provider choice is often safer for the first release.

------------------------------------------------------------------------

# 18. Search Engine Optimization

SEO is a major acquisition channel for a catalog-based platform.

## 18.1 Technical SEO

Implement: - Server-rendered or statically generated public pages where
appropriate. - Unique page titles. - Unique meta descriptions. -
Canonical URLs. - XML sitemap. - Robots.txt. - Breadcrumbs. - Open Graph
metadata. - Social sharing images. - Correct HTTP status codes. -
Permanent redirects for changed URLs. - Clean pagination behavior. -
Fast page loading. - Mobile-friendly layouts.

## 18.2 Structured data

Use schema markup only when the page content supports it.

Potential types: - `Product` for eligible product pages. - `Book` where
the data model and page qualify. - `BookSeries` where relevant. -
`Person` for author profiles. - `Organization` for publishers. -
`BreadcrumbList`. - `Article` for editorial guides. - `WebSite` and
`SearchAction` where appropriate.

Do not invent ratings, reviews, offers, availability or prices to obtain
rich results. Structured data must match visible page content and
current search engine requirements.

## 18.3 Product page SEO

Each product page should have: - Unique title and description. -
Descriptive URL. - High-quality cover image. - Useful original
description. - Author and publisher references. - Format and edition
details. - Relevant category links. - Related products. - Canonical URL.

Avoid mass-producing thin product pages with copied descriptions and no
useful information.

## 18.4 Editorial content strategy

Publish genuinely useful guides, for example: - How to choose a
language-learning ebook. - Ebook versus audiobook: which format suits
your routine? - How to choose a notebook for study. - Lined, dotted or
grid paper: what is the difference? - How to select a children's
activity book. - Reading lists for beginner language learners. - What to
look for in a guided journal. - How independent publishers bring books
to readers.

Editorial content should help readers make decisions, not simply repeat
product keywords.

## 18.5 Indexation rules

-   Index published product and category pages that provide useful
    information.
-   Noindex admin, account, internal search result variants where
    appropriate, and private pages.
-   Avoid indexing duplicate filter combinations.
-   Canonicalize equivalent pages.
-   Remove archived pages from the sitemap.
-   Return 404 or 410 appropriately for permanently removed content, or
    redirect only when a genuinely relevant replacement exists.

------------------------------------------------------------------------

# 19. Analytics and Reporting

## 19.1 What Krobbi should measure

**Discovery** - Sessions. - Landing pages. - Search queries. - Search
result clicks. - Category visits. - Collection visits. - Product detail
views.

**Outbound intent** - Provider button impressions. - Provider outbound
clicks. - Click-through rate from product page. - Clicks by product. -
Clicks by provider. - Clicks by territory, if reliably and lawfully
available. - Clicks by campaign or referral source.

**Catalog quality** - Products missing covers. - Products missing
descriptions. - Products without active provider links. - Broken
links. - Draft age. - Review queue size. - Duplicate product candidates.

**Editorial performance** - Guide views. - Guide-to-product clicks. -
Newsletter signups. - Collection engagement.

## 19.2 Core metrics

  -----------------------------------------------------------------------
  Metric                              Definition
  ----------------------------------- -----------------------------------
  Product views                       Number of product detail page views
                                      under the chosen analytics
                                      definition

  Outbound clicks                     Number of valid clicks to external
                                      provider pages

  Product click-through rate          Outbound clicks divided by eligible
                                      product views

  Search success rate                 Searches followed by a meaningful
                                      result interaction

  Empty search rate                   Searches returning no useful
                                      results

  Link health rate                    Active links divided by all links
                                      expected to be active

  Catalog completeness                Listings meeting required metadata
                                      standards

  Affiliate conversion rate           Confirmed eligible purchases
                                      divided by reported clicks, only
                                      when reliable provider data exists
  -----------------------------------------------------------------------

Do not call outbound clicks "sales". Keep affiliate-reported
transactions separate from analytics events.

## 19.3 Admin analytics dashboard

Provide date filters: - Today. - Last 7 days. - Last 30 days. - Last 90
days. - Custom range.

Show: - Trend over time. - Top products. - Top providers. - Top
categories. - Best-performing collections. - Search terms. - Outbound
click breakdown.

Apply minimum data thresholds or aggregation to avoid exposing
identifiable user behavior.

------------------------------------------------------------------------

# 20. Privacy, Security and Legal Readiness

Krobbi should collect the minimum information necessary to operate the
platform.

## 20.1 Privacy

-   Publish a privacy policy.
-   Explain analytics and cookies.
-   Obtain consent where legally required.
-   Provide unsubscribe controls for email.
-   Define retention periods.
-   Provide a contact route for privacy requests.
-   Avoid unnecessary personal data.
-   Use privacy-conscious analytics settings.
-   Document third-party processors.
-   Review cross-border data transfers where relevant.

The exact legal requirements depend on the business location, user
locations and service providers. Obtain qualified legal review before
launch.

## 20.2 Security

-   HTTPS everywhere.
-   Secure session cookies.
-   Strong admin authentication.
-   Multi-factor authentication for privileged users where possible.
-   Role-based access control.
-   Server-side authorization.
-   Input validation.
-   Output encoding.
-   CSRF protection where applicable.
-   Rate limiting.
-   Secure password hashing if passwords are managed directly.
-   Secrets stored outside source control.
-   Dependency updates.
-   Security headers.
-   Database backups.
-   Audit logging.
-   File upload validation.
-   Malware scanning where appropriate.
-   Protection against SQL injection, XSS, SSRF and open redirects.

## 20.3 Image upload security

For uploaded cover art and publisher logos: - Allow only approved file
types. - Validate actual file content, not only file extension. - Limit
file size and dimensions. - Re-encode images where appropriate. - Strip
unnecessary metadata. - Store outside executable application
directories. - Use generated storage keys rather than user-supplied
paths. - Check user permissions. - Record rights declarations and asset
source.

## 20.4 Content rights and takedown process

Krobbi needs a documented process for: - Copyright complaints. -
Trademark complaints. - Incorrect publisher attribution. - Unauthorized
cover images. - Unauthorized previews. - Defamatory or misleading
listing content. - Impersonation. - Incorrect retailer links.

The process should include a contact channel, evidence capture,
temporary review status, decision, response and audit record. Obtain
legal advice for the relevant jurisdictions.

## 20.5 Terms and policies

Before public launch, prepare: - Terms of Use. - Privacy Policy. -
Cookie Policy or notice. - Affiliate Disclosure. - Publisher Submission
Terms. - Content and Copyright Policy. - Contact / takedown process. -
Accessibility statement, if appropriate.

Do not copy another retailer's legal pages.

------------------------------------------------------------------------

# 21. Performance and Reliability

## 21.1 Performance goals

Use these as engineering targets, not guarantees: - Fast initial page
rendering on mobile. - Optimized image delivery. - Minimal JavaScript on
public pages. - Cached category and product data where safe. - Efficient
database queries. - Pagination for large lists. - Background processing
for noncritical work. - Stable operation during traffic spikes.

Measure Core Web Vitals using real-user data after launch.

## 21.2 Caching

Potential cache targets: - Homepage sections. - Category pages. -
Publisher profiles. - Author profiles. - Collection pages. - Published
product details.

Invalidate relevant caches when an editor changes or unpublishes
content.

Never cache private admin responses in a public cache.

## 21.3 Reliability

-   Automated database backups.
-   Restore tests.
-   Error monitoring.
-   Uptime monitoring.
-   Background job retry rules.
-   Dead-letter handling for repeated job failures.
-   Database connection limits.
-   Storage lifecycle policies.
-   Documented deployment rollback.

A backup is not proven until a restore has been tested.

------------------------------------------------------------------------

# 22. Content Operations and Catalog Governance

## 22.1 Product quality checklist

Before publishing, verify: - Correct title and subtitle. - Correct
author or creator. - Correct publisher. - Correct format. - Correct
language. - Correct product image and rights status. - Accurate
description. - Relevant category. - Valid provider destination. -
Correct edition and identifier. - No unsupported claims. - SEO title and
description. - Mobile page preview.

## 22.2 Duplicate detection

Potential duplicate signals: - Same ISBN. - Same external product
identifier. - Same title and author. - Similar title and publisher. -
Same edition and format.

Do not automatically merge products based only on similar titles.
Different formats and editions may be legitimate separate records.

## 22.3 Content freshness

Track: - Last metadata review. - Last provider-link review. - Last
image-rights review, where relevant. - Last editorial update.

Create admin reminders for old or incomplete listings.

## 22.4 Editorial standards

Descriptions should be: - Accurate. - Useful. - Readable. - Original or
properly licensed. - Clear about audience and format. - Free from
invented endorsements or fabricated reviews.

------------------------------------------------------------------------

# 23. Email and Notifications

Initial transactional emails may include: - Admin password reset. -
Publisher account verification. - Publisher claim request received. -
Publisher claim approved or rejected. - Product submission received. -
Product review decision. - Newsletter confirmation. - Newsletter
unsubscribe confirmation.

Operational notifications: - Broken provider link. - Product awaiting
review. - Scheduled publication failed. - Storage or background job
error. - Unusual admin login or security event.

Do not send marketing email without an appropriate lawful basis and
required consent. Include unsubscribe mechanisms.

------------------------------------------------------------------------

# 24. Internationalization and Localization

Krobbi may eventually serve readers in multiple countries.

Plan for: - Multiple interface languages. - Product language separate
from interface language. - Localized category labels. -
Territory-specific provider links. - Currency-aware display only when
reliable data exists. - Date and number localization. - Right-to-left
layout support if Arabic is introduced. - Translated editorial content
with canonical and alternate-language URL handling.

Do not assume that a product's language is the same as the visitor's
preferred interface language.

------------------------------------------------------------------------

# 25. Testing Strategy

## 25.1 Unit tests

Test: - Product validation. - Edition validation. - Slug generation. -
Provider URL validation. - Permission checks. - Publication rules. -
Filter parsing. - Analytics event validation.

## 25.2 Integration tests

Test: - Product creation and publication. - Provider link creation. -
Outbound redirect validation. - Click-event recording. - Image upload. -
Search. - Category filtering. - Publisher profile access. - Admin role
restrictions.

## 25.3 End-to-end tests

Test key journeys: 1. Visitor opens homepage. 2. Visitor searches for a
book. 3. Visitor filters by format. 4. Visitor opens a product. 5.
Visitor selects Amazon or Kobo. 6. Visitor is redirected to the correct
external destination. 7. Admin creates a product. 8. Admin publishes a
product. 9. Editor updates a collection. 10. Unauthorized user is
blocked from admin operations.

## 25.4 Security tests

Test: - Open redirect attempts. - Unauthorized product edits. -
Privilege escalation. - Malicious image uploads. - SQL injection. -
XSS. - CSRF where applicable. - Rate-limit behavior. - Session
expiration. - Password reset flow. - Secret exposure.

## 25.5 Accessibility tests

Include: - Keyboard-only navigation. - Screen-reader checks. - Color
contrast. - Heading hierarchy. - Form error announcements. - Focus
handling. - Mobile zoom and text resizing.

## 25.6 Browser and device tests

Test current major versions of: - Chrome. - Edge. - Firefox. - Safari. -
Android browsers. - iOS Safari.

------------------------------------------------------------------------

# 26. Deployment and DevOps

## 26.1 Production services

A typical deployment may include: - Frontend and application server. -
PostgreSQL database. - Object storage. - CDN. - Background worker. -
Scheduled job runner. - Monitoring and alerting. - Email provider.

The exact deployment can be consolidated for the initial release,
provided backups, security and resource limits are handled correctly.

## 26.2 CI/CD pipeline

On every pull request: 1. Install dependencies. 2. Run formatting and
lint checks. 3. Run type checks. 4. Run unit tests. 5. Run integration
tests where practical. 6. Build the application. 7. Run security and
dependency checks.

On approved production deployment: 1. Create or verify a backup. 2.
Apply reviewed database migrations. 3. Deploy application. 4. Run health
checks. 5. Verify key public pages. 6. Verify outbound-link route. 7.
Monitor errors. 8. Roll back if critical checks fail.

## 26.3 Configuration and secrets

Example environment variables (names are illustrative):

``` env
APP_ENV=production
APP_URL=https://krobbi.example
DATABASE_URL=
AUTH_SECRET=
STORAGE_ENDPOINT=
STORAGE_BUCKET=
STORAGE_ACCESS_KEY=
STORAGE_SECRET_KEY=
EMAIL_PROVIDER_API_KEY=
ANALYTICS_KEY=
ERROR_MONITORING_DSN=
```

Never commit real credentials. Keep a safe `.env.example` with
placeholders only.

## 26.4 Operational documentation

Maintain: - Setup instructions. - Deployment instructions. - Backup and
restore procedure. - Database migration procedure. - Incident response
notes. - Admin guide. - Provider-link policy. - Content moderation
guide. - Security contact. - Service ownership list.

------------------------------------------------------------------------

# 27. Implementation Roadmap

Build Krobbi in controlled phases. The first goal is a dependable
catalog and external-link journey, not a large collection of unfinished
features.

## Phase 0 --- Product definition

Deliverables: - Confirm brand identity and logo. - Confirm primary
audiences. - Confirm launch product types. - Confirm initial
retailer/provider list. - Confirm affiliate strategy and program
eligibility. - Agree on content rights and asset sources. - Finalize
page map and core user journeys. - Approve technical stack. - Define
launch markets and languages.

Acceptance: - Product scope approved. - External purchase model
documented. - No ambiguous responsibility for checkout or fulfilment.

## Phase 1 --- Foundation

Deliverables: - Repository and development environments. - Application
shell. - Database schema. - Authentication. - Admin roles. - Design
tokens. - Header and footer. - Error handling. - Logging. - CI checks.

Acceptance: - Application builds and deploys to staging. - Admin access
is protected. - Database migrations are reproducible.

## Phase 2 --- Catalog and admin

Deliverables: - Product records. - Editions and formats. - Authors. -
Publishers. - Categories and tags. - Product images. - Provider
records. - Provider links. - Admin product CRUD. - Draft and publish
workflow. - Audit log.

Acceptance: - Admin can create, edit, preview and publish a complete
product. - Invalid or unauthorized data is rejected.

## Phase 3 --- Public storefront

Deliverables: - Homepage. - Catalog. - Product detail. - Category
pages. - Publisher pages. - Author pages. - Collections. - Responsive
layouts. - Search and filters. - Empty and error states.

Acceptance: - Visitors can discover a product and understand its format
and publisher. - Public pages display published data only.

## Phase 4 --- External purchase journey

Deliverables: - Provider buttons. - Safe outbound-link handling. -
Approved affiliate tracking. - Click analytics. - Provider link
administration. - Link status monitoring. - Affiliate disclosure.

Acceptance: - Every purchase action points to the correct approved
external destination. - Invalid destinations cannot be used as open
redirects. - Clicks are reported as clicks, not purchases.

## Phase 5 --- SEO and editorial

Deliverables: - Metadata. - Canonicals. - Sitemap. - Robots rules. -
Structured data. - Editorial guide pages. - Related products. - Social
sharing previews. - Performance improvements.

Acceptance: - Public pages have unique metadata. - Sitemap contains only
eligible public pages. - Structured data matches visible content.

## Phase 6 --- Launch readiness

Deliverables: - Privacy and legal pages. - Accessibility review. -
Security review. - Backup and restore test. - Browser testing. -
Production monitoring. - Admin training. - Content quality review. -
Broken-link review. - Launch checklist.

Acceptance: - No critical security or navigation defects. - Core user
journeys pass. - Production rollback and restore procedures are
documented.

## Phase 7 --- Growth

Potential deliverables: - Publisher portal. - Publisher claims. - Saved
products. - User accounts. - Reading lists. - Newsletter automation. -
Advanced recommendations. - Affiliate conversion imports. - Sponsored
campaigns. - Additional providers. - Multilingual support.

Do not start every growth feature at once. Prioritize based on real
catalog usage and operational needs.

------------------------------------------------------------------------

# 28. Suggested Development Backlog

## Epic A --- Platform foundation

-   [ ] Create repository and project structure.
-   [ ] Configure development, staging and production.
-   [ ] Configure database and migrations.
-   [ ] Add authentication.
-   [ ] Add role-based authorization.
-   [ ] Add application logging.
-   [ ] Add error monitoring.
-   [ ] Add automated checks.
-   [ ] Add environment configuration.
-   [ ] Add health endpoint.

## Epic B --- Catalog

-   [ ] Create product model.
-   [ ] Create edition model.
-   [ ] Create author model.
-   [ ] Create publisher model.
-   [ ] Create category model.
-   [ ] Create tag model.
-   [ ] Create product-image model.
-   [ ] Add metadata validation.
-   [ ] Add duplicate detection assistance.
-   [ ] Add draft and publish status.
-   [ ] Add archive behavior.

## Epic C --- Providers and outbound links

-   [ ] Create provider model.
-   [ ] Create provider-link model.
-   [ ] Add allowed-domain validation.
-   [ ] Add provider link administration.
-   [ ] Add safe outbound route where permitted.
-   [ ] Add outbound-click event.
-   [ ] Add affiliate disclosure.
-   [ ] Add territory support.
-   [ ] Add link review status.
-   [ ] Add link monitoring job.

## Epic D --- Public storefront

-   [ ] Build homepage.
-   [ ] Build catalog page.
-   [ ] Build product cards.
-   [ ] Build product detail page.
-   [ ] Build category pages.
-   [ ] Build author pages.
-   [ ] Build publisher pages.
-   [ ] Build collections.
-   [ ] Add breadcrumbs.
-   [ ] Add responsive navigation.
-   [ ] Add loading and empty states.

## Epic E --- Search and discovery

-   [ ] Add search endpoint.
-   [ ] Add title and author search.
-   [ ] Add category filters.
-   [ ] Add format filters.
-   [ ] Add language filters.
-   [ ] Add notebook specification filters.
-   [ ] Add sorting.
-   [ ] Add pagination.
-   [ ] Add empty-search analytics.
-   [ ] Add related products.

## Epic F --- Editorial and SEO

-   [ ] Add editorial article model.
-   [ ] Add article editor.
-   [ ] Add metadata editor.
-   [ ] Add sitemap generation.
-   [ ] Add robots rules.
-   [ ] Add canonical URLs.
-   [ ] Add Open Graph metadata.
-   [ ] Add structured data.
-   [ ] Add redirect management.
-   [ ] Add SEO quality checks.

## Epic G --- Analytics and operations

-   [ ] Add product view events.
-   [ ] Add outbound click events.
-   [ ] Add admin overview.
-   [ ] Add provider reporting.
-   [ ] Add broken-link report.
-   [ ] Add catalog completeness report.
-   [ ] Add audit log viewer.
-   [ ] Add scheduled jobs.
-   [ ] Add backup monitoring.
-   [ ] Add incident documentation.

## Epic H --- Publisher portal (later)

-   [ ] Add publisher registration.
-   [ ] Add email verification.
-   [ ] Add publisher claim request.
-   [ ] Add verification workflow.
-   [ ] Add product submission form.
-   [ ] Add moderation queue.
-   [ ] Add publisher dashboard.
-   [ ] Add publisher-level analytics.
-   [ ] Add publisher notifications.

------------------------------------------------------------------------

# 29. Launch Acceptance Checklist

## Business and compliance

-   [ ] Krobbi's role as a discovery platform is clear.
-   [ ] External providers are identified accurately.
-   [ ] Affiliate relationships are disclosed.
-   [ ] Provider program terms have been reviewed.
-   [ ] Product image and description rights are documented.
-   [ ] Privacy and terms pages are published.
-   [ ] Customer support responsibility is clear.

## Catalog

-   [ ] Product titles and formats are accurate.
-   [ ] Product images are authorized.
-   [ ] Categories are consistent.
-   [ ] Publisher and author records are correct.
-   [ ] Provider URLs are valid.
-   [ ] No draft products are publicly visible.
-   [ ] Product pages have useful descriptions.

## Technical

-   [ ] HTTPS works.
-   [ ] Admin access is protected.
-   [ ] Roles are enforced server-side.
-   [ ] Outbound redirects are safe.
-   [ ] Database backups run.
-   [ ] Restore procedure has been tested.
-   [ ] Monitoring and alerts work.
-   [ ] No secrets are exposed.
-   [ ] Core tests pass.

## User experience

-   [ ] Homepage works on mobile.
-   [ ] Search returns useful results.
-   [ ] Filters work.
-   [ ] Product pages are readable.
-   [ ] Provider links are clearly labeled.
-   [ ] External purchase journey works.
-   [ ] Accessibility basics are covered.
-   [ ] Error and empty states are clear.

## SEO and analytics

-   [ ] Titles and descriptions are unique.
-   [ ] Sitemap is accessible.
-   [ ] Robots rules are correct.
-   [ ] Canonical URLs are correct.
-   [ ] Structured data is valid and truthful.
-   [ ] Analytics events are working.
-   [ ] Outbound clicks are not mislabeled as sales.

------------------------------------------------------------------------

# 30. Product Decisions to Confirm Before Development

The following decisions affect the implementation and should be made
deliberately.

1.  **Brand:** Confirm the final Krobbi logo, typography and colors.
2.  **Launch catalog:** Decide whether launch focuses on ebooks and
    notebooks or includes audiobooks, journals and workbooks from day
    one.
3.  **Initial providers:** Confirm which retailer links will be
    supported first---Amazon, Kobo or both.
4.  **Affiliate status:** Confirm whether Krobbi will use approved
    affiliate programs immediately or initially use ordinary external
    links.
5.  **Catalog ownership:** Decide whether only Krobbi admins can create
    listings at launch, with publisher submissions introduced later.
6.  **Languages:** Decide the initial interface language and
    product-language coverage.
7.  **Markets:** Identify initial customer markets and retailer
    territories.
8.  **Price policy:** Decide whether to omit prices initially or display
    only verified provider-sourced prices.
9.  **Analytics:** Decide what events are essential and what consent is
    required.
10. **Technology:** Approve the stack and hosting model before database
    and API implementation.

These are product decisions, not reasons to delay building the
foundation. The architecture should keep them configurable where
practical.

------------------------------------------------------------------------

# 31. Recommended Initial Release

The recommended first release is deliberately focused.

**Build now** - Public homepage. - Ebooks and notebooks catalog. -
Product detail pages. - Product editions and formats. - Categories and
filters. - Search. - Publisher and author pages. - Collections. - Admin
dashboard. - Provider and external-link management. - Amazon and Kobo
link support. - Outbound click analytics. - SEO foundations. - Legal and
affiliate disclosure pages.

**Build after launch** - Publisher self-service portal. - Customer
accounts. - Saved lists. - Personalized recommendations. - Advanced
affiliate reporting. - Sponsored campaigns. - Multilingual UI. - More
retailer integrations.

This gives Krobbi a complete and usable business product without taking
on the cost and complexity of a full ecommerce checkout system.

------------------------------------------------------------------------

# 32. Definition of Done

Krobbi's initial release is ready when a visitor can:

1.  Open the homepage on a phone or desktop.
2.  Browse ebooks and notebooks.
3.  Search for a title, author or subject.
4.  Filter the catalog by relevant product attributes.
5.  Open a detailed product page.
6.  Understand whether the product is an ebook, audiobook or physical
    notebook.
7.  Review its description and specifications.
8.  See which external providers offer a purchase destination.
9.  Select a provider and reach the correct external product page.
10. Understand that checkout and fulfilment happen with the provider.

An authorized admin must also be able to:

1.  Sign in securely.
2.  Create and edit products.
3.  Manage editions and formats.
4.  Upload authorized cover images.
5.  Manage publishers, authors and categories.
6.  Add and validate provider links.
7.  Preview and publish products.
8.  Create homepage collections.
9.  Review outbound-click analytics.
10. Identify broken or incomplete listings.

The system must enforce permissions, protect customer privacy, preserve
catalog integrity and provide a tested backup and recovery process.

------------------------------------------------------------------------

# 33. Final Product Direction

Krobbi should become a trusted discovery layer between readers and the
places where books and notebooks are sold.

Its competitive advantage should not depend on pretending to be another
Amazon or Kobo. It should come from:

-   A carefully organized catalog.
-   High-quality book and notebook presentation.
-   Useful editorial recommendations.
-   Strong discovery and search.
-   Reliable publisher and edition information.
-   Transparent external retailer choices.
-   A recognizable brand.
-   A scalable catalog and publishing workflow.

The initial technical and commercial strategy is therefore:

**Krobbi discovers. Publishers provide accurate product information.
Retailers complete the sale.**

Build the platform around this separation from the beginning. It keeps
the first release focused, reduces operational complexity and leaves
room to introduce new providers, publisher tools and additional business
models as Krobbi grows.

------------------------------------------------------------------------

# Appendix A --- Product Listing Example

Illustrative example only; verify all actual metadata and provider
destinations before publication.

``` yaml
title: Complete Spanish
subtitle: Intermediate
slug: complete-spanish-intermediate
product_type: book
language: en
learning_language: es
audience: adult-learners
publisher: Bifti Publisher
formats:
  - format: ebook
    providers:
      - name: Amazon
        url: "https://www.amazon.example/product"
      - name: Kobo
        url: "https://www.kobo.example/product"
  - format: paperback
    providers:
      - name: Amazon
        url: "https://www.amazon.example/paperback"
categories:
  - language-learning
  - spanish
status: draft
```

The example URLs are placeholders and must never be published as real
retailer links.

# Appendix B --- Suggested Admin Sidebar

-   Overview
-   Products
    -   All Products
    -   Add Product
    -   Editions
    -   Pending Review
    -   Archived
-   Catalog
    -   Categories
    -   Tags
    -   Authors
    -   Publishers
-   Providers
    -   Provider Directory
    -   Product Links
    -   Link Health
-   Collections
-   Editorial
    -   Articles
    -   Guides
-   Publishers
    -   Claims
    -   Submissions
-   Analytics
    -   Overview
    -   Product Performance
    -   Provider Clicks
    -   Search Analytics
-   Users & Roles
-   Audit Logs
-   Settings
    -   Brand
    -   SEO
    -   Integrations
    -   Privacy
    -   Notifications

# Appendix C --- Suggested Public Footer

**Explore** - Ebooks - Audiobooks - Notebooks - Journals - Workbooks -
Collections

**Discover** - Categories - Authors - Publishers - Guides

**About** - About Krobbi - Contact - Publisher Information

**Policies** - Terms - Privacy - Cookies - Affiliate Disclosure -
Copyright and Content Policy

Include a short statement that purchases are completed on external
retailer websites.

# Appendix D --- Key Engineering Rules

1.  Never treat an outbound click as a sale.
2.  Never invent a retailer URL, price, rating or availability claim.
3.  Never accept arbitrary public redirect destinations.
4.  Never expose draft or private products through public APIs.
5.  Never rely on frontend-only authorization.
6.  Never upload or display copyrighted previews without appropriate
    permission.
7.  Never scrape retailer data where prohibited by provider terms.
8.  Never store secrets in source control.
9.  Never assume every format shares the same product identifier.
10. Never publish a product without a clear format and valid destination
    or an explicit non-purchase informational status.
11. Keep provider integrations modular.
12. Keep editorial content useful and original.
13. Keep affiliate and sponsored relationships transparent.
14. Test database restoration, not just backup creation.
15. Make mobile discovery and provider selection first-class
    requirements.

**End of specification.**
