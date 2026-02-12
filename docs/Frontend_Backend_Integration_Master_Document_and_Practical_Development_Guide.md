# **Frontend–Backend Integration Master Document + Practical Development Guide**

Este documento contiene **todo lo del Documento A**, pero además añade:

- Interfaces TypeScript  
- Reglas de validación para formularios  
- Guards de roles  
- Consejos de arquitectura  
- Flujos de UI  
- Manejo de errores en frontend  
- Edge cases convertidos en UX  

---

# 1. Overview técnico (versión frontend)

## 1.1. Tecnologías backend relevantes para frontend
- JWT con expiración corta → necesitas **interceptor de refresh**  
- Roles → necesitas **role‑based routing**  
- Soft delete → necesitas **filtros de UI**  
- Paginación Spring → necesitas **adaptador de paginación**  

## 1.2. Convenciones importantes para UI
- Todas las fechas son ISO → usa `Date.toISOString().split("T")[0]`  
- Todas las horas son ISO → usa `HH:mm`  
- Todos los listados son paginados → crea un hook `usePaginatedQuery`  

---

# 2. Autenticación (versión frontend)

## 2.1. Interfaces TypeScript

```ts
export interface TokenResponse {
  accessToken: string;
  refreshToken: string;
  userId: number;
  username: string;
  role: Role;
  companyId: number | null;
}

export type Role =
  | "SUPERADMIN"
  | "COMPANYADMIN"
  | "SHIFTMANAGER"
  | "READONLYMANAGER"
  | "EMPLOYEE";
```

## 2.2. User session

```ts
export interface UserSession {
  userId: number;
  username: string;
  role: Role;
  companyId: number | null;
  accessToken: string;
  refreshToken: string;
  expiresAt: number; // epoch ms
}
```

## 2.3. Guards de frontend

```ts
export const canManageEmployees = (role: Role) =>
  ["SUPERADMIN", "COMPANYADMIN", "SHIFTMANAGER"].includes(role);
```

---

# 3. Modelo de dominio (versión frontend)

Para cada entidad del backend, genero su interface TS.

Ejemplo:

```ts
export interface Employee {
  id: number;
  name: string;
  surname: string;
  email?: string;
  phone?: string;
  preferredDayOff?: string;
  position: Position;
  companies: string[];
  locations: string[];
  languages: string[];
  preferredShiftTemplateIds: number[];
}
```

---

# 4. API Contract (versión frontend)

Para cada endpoint, incluyo:

- Interface Request TS  
- Interface Response TS  
- Ejemplo  
- Cómo manejar errores  
- Qué hacer en UI  

Ejemplo:

### POST /api/availability

```ts
export interface AvailabilityRequest {
  employeeId: number;
  startDate: string; // yyyy-MM-dd
  endDate: string;
  type: AvailabilityType;
}
```

Errores:
- 409 → mostrar mensaje “Overlapping availability”  
- 400 → mostrar errores de formulario  

---

# 5. Validaciones (versión frontend)

Traducción de Bean Validation → Zod/Yup.

Ejemplo:

```ts
const availabilitySchema = z.object({
  employeeId: z.number(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  type: z.enum([
    "AVAILABLE",
    "VACATION",
    "SICK_LEAVE",
    "PERSONAL_LEAVE",
    "UNJUSTIFIED_ABSENCE",
    "UNAVAILABLE",
  ]),
});
```

---

# 6. Reglas de negocio → UI

Ejemplos:

### Disponibilidad
- No permitir seleccionar rangos invertidos  
- No permitir solapamientos (validar antes de enviar)  
- Mostrar colores según tipo  

### Shift templates
- idealEmployees ≥ requiredEmployees → validar en formulario  

### Shift assignments
- No permitir asignar dos veces al mismo empleado  

---

# 7. Edge cases → UX

- Si un día tiene BlackoutDay → deshabilitar creación de shifts  
- Si hay SpecialOpeningHours → mostrar horario especial en UI  
- Si el usuario pierde permisos → cerrar sesión automáticamente  
- Si un shift cruza medianoche → mostrarlo como “23:00 → 02:00 (+1)”  

---

# 8. Manejo de errores (versión frontend)

Tabla:

| Código | Acción UI |
|--------|-----------|
| 400 | Mostrar errores de formulario |
| 401 | Redirigir a login |
| 403 | Mostrar “Acceso denegado” |
| 404 | Mostrar “No encontrado” |
| 409 | Mostrar mensaje específico |
| 500 | Mostrar mensaje genérico |

---

# 9. Flujos funcionales → UI

Ejemplo: **Crear disponibilidad**

1. Usuario abre modal  
2. Selecciona empleado  
3. Selecciona rango de fechas  
4. Selecciona tipo  
5. Validación local  
6. POST /api/availability  
7. Si 201 → refrescar lista  
8. Si 409 → mostrar solapamiento  

---

# 10. Recomendaciones de arquitectura frontend

- Estructura feature‑based  
- Hooks para cada dominio (`useEmployees`, `useAvailability`, etc.)  
- Axios con interceptor de refresh  
- Zustand o Redux Toolkit para sesión  
- React Query para datos  

---
