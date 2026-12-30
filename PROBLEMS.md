# Known Problems - Organisation App

Findings from a code review on 2026-12-30. None of these are fixed yet.

## Bugs

### 1. Session refresh never runs
File: `app/Http/Middleware/DomainCheckMiddleware.php`

`_refreshSessionData()` sets `refresh_at` to `date('U') + 3600`.
The check in `handle()` is:

```php
date('U') - $request->session()->get('__saas.refresh_at') > 3600
```

That value is always negative, so the condition is always false.
After the first load, the organisation data in the session never refreshes.

Fix: compare `time() >= refresh_at`, or store `time()` and check `now - refresh_at > 3600`.

### 2. Success flash shows after a failure
File: `app/Http/Controllers/OrganisationUserController.php` (`updateStatus`)

When the back office returns `errors`, the method calls `flashDanger(...)` but does not return.
It then always calls `flashSuccess(...)`. The user sees both messages.

Fix: return after `flashDanger(...)`.

### 3. `env()` used at runtime
Files:
- `app/Services/BackOfficeService.php`
- `app/Services/SaasService.php`
- `app/Models/School.php` (`getLogoUrlAttribute`)
- `app/Models/Payment.php` (`getEvidenceUrlAttribute`)
- `app/Http/Middleware/DomainCheckMiddleware.php`

These call `env(...)` directly. With `config:cache` in production, `env()` returns `null` outside config files.

Fix: move `BACKOFFICE_URL`, `DEV_DOMAIN` and `SAAS_API_KEY` into `config/services.php`.

### 4. Dead / misleading service binding
File: `app/Providers/AppServiceProvider.php`

`boot()` binds `SaasService` with `new SaasService('')`, but the constructor takes no arguments.

Fix: remove the binding, or register `SaasService` without arguments.

### 5. Emails and details leak in error messages
Files:
- `app/Http/Controllers/SchoolController.php` (`storeEmployee`)
- `app/Http/Controllers/SchoolController.php` (`update`)

`storeEmployee` returns `'... Error: ' . $e->getMessage()` to the user.
`update` throws `new \Exception('School not found')` instead of `abort(404)`.

Fix: log the detail, show a generic message, and use `abort(404)` for the tenant check.

## Code Quality

### 6. Missing request validation on write actions
Files:
- `app/Http/Controllers/SchoolController.php` (`store`, `update`)
- `app/Http/Controllers/OrganisationUserController.php` (`store`)

These pass `$request->except(...)` or `$request->input()` straight to the back office.
`$request->logo` is read without a `hasFile()` check.

Fix: validate required fields, email, country and logo file rules before calling the back office.

### 7. Duplicated error-flattening code
Files:
- `app/Http/Controllers/SchoolController.php` (`storeEmployee`)
- `app/Http/Controllers/InvoiceController.php` (`storePayment`, `destroyPayment`)

The same "flatten errors array to strings" logic appears in three places.

Fix: extract it into one helper in `app/helper.php` or a small service.

### 8. Tenant scope is implicit
File: `app/Models/User.php`, `app/Models/School.php`

The `for_organisation` global scope calls `organisation('id')`, which aborts with 403 when there is no session organisation.
This is fragile in console commands, seeders, tests and queue jobs.

Fix: use a tenant resolver that fails clearly, or pass the organisation explicitly in those cases.

### 9. No pagination on lists
Files:
- `app/Http/Controllers/SchoolController.php` (`index`)
- `app/Http/Controllers/OrganisationUserController.php` (`index`)

Both use `get()`. Large organisations will load every row.
`InvoiceController` already paginates correctly.

Fix: paginate the school and user lists.

### 10. Leftover starter-kit pieces
Files:
- `resources/js/components/app-sidebar.tsx`
- `app/Providers/FortifyServiceProvider.php`
- `app/Actions/Fortify/CreateNewUser.php`

The sidebar footer links to the Laravel starter kit repo and docs.
`Fortify::registerView` and `CreateNewUser` still exist, but registration is disabled in `config/fortify.php`.

Fix: remove or replace the starter-kit links and dead registration code.

## Testing

### 11. Weak tests
File: `tests/Pest.php`

`RefreshDatabase` is commented out, so feature tests may hit the real database.
There are tests for invoices and school show, but nothing for the middleware, tenant scoping or user status update.
The session refresh bug (item 1) would have been caught by a middleware test.

Fix: enable `RefreshDatabase` and add tests for the bugs above.

## Incomplete Features (from README)

- Locale and timezone auto-detect
- Organisation profile edit (name, logo, contact info, address, timezone, locale)
- Dashboard (school count, employees, active students, subscription expiry)
- Translations: English, Spanish, French
- Custom guard `OrganisationUser`
- User edit and activate/deactivate in the UI (activate/deactivate exists, editing does not)
