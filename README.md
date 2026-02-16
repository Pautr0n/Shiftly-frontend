# 🚀 Shifterizator Frontend - Multi-Business Schedule Management UI

📄 **Description - App Statement**

Shifterizator Frontend is the web application interface for the Shifterizator automatic multi-business schedule generator. Built with React and TypeScript, it provides an intuitive UI for managing companies, employees, shifts, availability, and schedules across multiple business locations. The frontend consumes the Shifterizator backend REST API and supports the full role-based access control hierarchy (super administrators, company administrators, shift managers, read-only managers, and employees).

Key features include:
- Calendar views for shifts and schedules (FullCalendar)
- Drag-and-drop shift assignment and reordering
- Employee availability and preference management
- Shift assignment confirmation workflow
- In-app notifications for shift assignments
- Role-based UI rendering and navigation
- JWT-based authentication with token refresh
- Responsive layout with Tailwind CSS
- Form validation with React Hook Form and Zod
- Data export (Excel/XLSX support)
- Charts and dashboards (Recharts)

---

💻 **Technologies Used**

- **React 19** - UI library
- **TypeScript** - Type-safe JavaScript
- **Vite 7** - Build tool and dev server
- **React Router 7** - Client-side routing
- **TanStack React Query** - Server state management and caching
- **Axios** - HTTP client for API requests
- **Zustand** - Client-side state management
- **React Hook Form** - Form handling
- **Zod** - Schema validation
- **FullCalendar** - Calendar and scheduling views
- **@dnd-kit** - Drag-and-drop (shift assignments, reordering)
- **Tailwind CSS 4** - Utility-first CSS framework
- **Recharts** - Charts and visualizations
- **date-fns** - Date utilities
- **xlsx** - Excel export
- **React Hot Toast** - Toast notifications
- **ESLint & Prettier** - Linting and formatting

---

📋 **Requirements**

- **Node.js 20+** (LTS recommended)
- **npm** or **yarn** or **pnpm**
- **Shifterizator Backend** - Running API (default: `http://localhost:8080/api`)
- **Git** (for cloning the repository)

---

🛠️ **Installation**

1. **Clone this repository:**
   ```bash
   git clone https://github.com/Pautr0n/Shifterizator-frontend.git
   ```

2. **Navigate to the project directory:**
   ```bash
   cd shifterizator-frontend
   ```

3. **Set up environment:**
   
   Copy `.env.example` to `.env` and configure the API base URL:
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` and set `VITE_API_BASE_URL` to your backend API URL (default: `http://localhost:8080/api`).

4. **Install dependencies:**
   ```bash
   npm install
   ```
   Or with yarn:
   ```bash
   yarn install
   ```
   Or with pnpm:
   ```bash
   pnpm install
   ```

---

▶️ **Execution**

1. **Development mode:**
   ```bash
   npm run dev
   ```
   Or:
   ```bash
   yarn dev
   ```
   Or:
   ```bash
   pnpm dev
   ```

   The application will start on `http://localhost:5173` (or the next available port).

2. **Linting:**
   ```bash
   npm run lint
   ```

3. **Production build:**
   ```bash
   npm run build
   ```

4. **Preview production build locally:**
   ```bash
   npm run preview
   ```

5. **Default login credentials (when using seeded backend):**
   When the backend runs with `dev` or `test` profile, you can log in with:
   - **SUPERADMIN**: `superadmin` / `SuperAdmin1!`
   - **COMPANYADMIN**: `admin` / `Admin123!`
   - **SHIFTMANAGER**: `manager` / `Manager123!`
   - **EMPLOYEE**: `employee` / `Employee123!`

---

🌐 **Deployment**

1. **Configure environment variables:**
   - `VITE_API_BASE_URL` - Backend API base URL (e.g. `https://api.example.com/api`)
   - `VITE_ENV` - Environment label (e.g. `production`)

2. **Build the application:**
   ```bash
   npm run build
   ```
   This creates optimized static files in the `dist/` directory.

3. **Deploy the `dist/` folder:**
   Serve the contents of `dist/` with any static file server (e.g. Nginx, Apache, Vercel, Netlify, GitHub Pages).

4. **Using Docker:**
   The project includes a multi-stage `Dockerfile` and `nginx.conf` for production builds.

   **Standalone build:**
   ```bash
   docker build --build-arg VITE_API_BASE_URL=http://localhost:8080/api -t shifterizator-frontend .
   docker run -p 3000:80 shifterizator-frontend
   ```

   **Full stack (with backend):** Add this frontend as a sibling to the backend repo and run `docker-compose up -d --build` from the backend directory. See the backend [DEPLOYMENT.md](https://github.com/Pautr0n/Shifterizator-backend) for details.

---

🤝 **Contributions**

Contributions are welcome! Please follow these steps to contribute:

1. **Fork the repository**

2. **Create a new branch:**
   ```bash
   git checkout -b feature/NewFeature
   ```

3. **Make your changes and commit them:**
   ```bash
   git add .
   git commit -m 'Add New Feature'
   ```

4. **Push changes to your branch:**
   ```bash
   git push origin feature/NewFeature
   ```

5. **Create a pull request**

**Guidelines:**
- Follow the existing code style and conventions
- Use TypeScript strictly
- Run `npm run lint` and fix any issues
- Update documentation as needed
- Ensure the application builds successfully (`npm run build`)

---

## 📚 Additional Resources

- **Shifterizator Backend** - [shifterizator-backend](https://github.com/Pautr0n/shifterizator-backend) - REST API and core logic
- **Backend Swagger UI** - Interactive API docs at `http://localhost:8080/swagger-ui.html` when running backend with dev/test profile

---

## 🔐 Security

This frontend uses JWT-based authentication and communicates with the Shifterizator backend. Tokens are stored in memory/local storage and sent with each API request. Access is controlled by the backend's role-based access control (RBAC):

- **SUPERADMIN** → Full system access
- **COMPANYADMIN** → Company-level access
- **SHIFTMANAGER** → Location-level access
- **READONLYMANAGER** → Read-only location access
- **EMPLOYEE** → Self-service access

---

## 📝 License

See the [LICENSE](LICENSE) file for details.
