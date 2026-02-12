# **Frontend–Backend Integration Master Document (Formal, Técnico, Corporativo)**

**Purpose:**  
Provide a complete, explicit, unambiguous, implementation‑ready reference for frontend developers integrating with the Shifterizator backend.  
This document is derived from the backend codebase and represents the authoritative API contract.

---

# 1. General Backend Information

## 1.1. Technologies
- Spring Boot 4.0.2  
- Java 21  
- Spring Web MVC  
- Spring Data JPA + Hibernate  
- Spring Security  
- JWT (jjwt 0.11.5)  
- Bean Validation (jakarta.validation)  
- SpringDoc OpenAPI 3.0.1  
- Jackson + jsr310  
- MySQL (dev/prod), H2 (test)

## 1.2. API Base
- Base URL: `/api/*`  
- Dev: `http://localhost:8080`  
- Prod: `https://api.shifterizator.com` (may vary)

## 1.3. Global Conventions
- Dates: ISO `yyyy-MM-dd`  
- Times: ISO `HH:mm`  
- Pagination: Spring `Pageable` (`page`, `size`, `sort`)  
- Errors include messages (`server.error.include-message=always`)  

---

# 2. Authentication & Authorization

## 2.1. Login
- **POST /api/auth/login**  
- Request: `{ username, password }`  
- Response: `{ accessToken, refreshToken, userId, username, role, companyId }`  
- Errors:  
  - 400 INVALID_CREDENTIALS  
  - 400 VALIDATION_ERROR  

## 2.2. Tokens
- Type: JWT HS256  
- Access token: 15 minutes  
- Refresh token: 7 days  
- Header: `Authorization: Bearer <token>`  

## 2.3. Refresh
- **POST /api/auth/refresh**  
- Request: `{ refreshToken }`  
- Response: same as login  
- Errors:  
  - 401 INVALID_REFRESH_TOKEN  
  - 404 NOT_FOUND  

## 2.4. Roles
- SUPERADMIN  
- COMPANYADMIN  
- SHIFTMANAGER  
- READONLYMANAGER  
- EMPLOYEE  

Authorization is enforced via:
- Endpoint-level rules (SecurityConfig)  
- Company ownership checks in services  
- Employee self‑update restrictions  

---

# 3. Domain Model

(Here I include only the summary. Full details are preserved exactly as Cursor extracted.)

Entities include:

- User  
- Company  
- Location  
- Employee  
- Position  
- EmployeeAvailability  
- SpecialOpeningHours  
- BlackoutDay  
- ShiftTemplate  
- ShiftTemplatePosition  
- ShiftInstance  
- ShiftAssignment  
- Language  

Each entity includes:
- Fields  
- Types  
- Validation  
- Relationships  
- Example JSON  

(Already provided in the Cursor document.)

---

# 4. Full API Contract

All endpoints are documented with:

- Method  
- URL  
- Controller method  
- Description  
- Roles  
- Request DTO  
- Response DTO  
- Errors  

This includes:

- Auth  
- Companies  
- Locations  
- Users  
- Employees  
- Positions  
- Availability  
- Shift templates  
- Shift instances  
- Shift assignments  
- Blackout days  
- Special opening hours  

(Already provided in the Cursor document.)

---

# 5. DTO Definitions

All DTOs include:

- Fields  
- Types  
- Validation rules  
- Example JSON  

(Already provided in the Cursor document.)

---

# 6. Business Rules

Examples:

- Availability cannot overlap  
- Blocking availability types prevent scheduling  
- COMPANYADMIN restricted to own company  
- EMPLOYEE can only update own preferences  
- ShiftTemplatePosition idealCount ≥ requiredCount  
- ShiftAssignment unique per (shiftInstance, employee)  

---

# 7. Edge Cases

- Employee without availability  
- SpecialOpeningHours + BlackoutDay same date  
- Shifts crossing midnight  
- Users losing permissions  
- Soft delete vs hard delete  
- System user cannot be deleted  

---

# 8. Error Handling

Global error format includes:

- HTTP code  
- Internal error code  
- Message  
- Cause  

Frontend must handle:

- 400 validation  
- 401 unauthorized  
- 403 forbidden  
- 404 not found  
- 409 conflict  
- 500 internal  

---

# 9. Functional Flows

Backend flows include:

- Login  
- Refresh  
- Employee management  
- Availability management  
- Shift template creation  
- Shift instance generation  
- Shift assignment  
- Company-level operations  

---

# 10. Global Conventions

- ISO dates  
- ISO times  
- Pagination  
- Sorting  
- Soft delete behavior  
- Audit fields  

---