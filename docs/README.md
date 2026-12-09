# Archia (formerly CredSort)

**Business loans, made simple and transparent.**

Archia is a Swiss FinTech platform connecting small and medium-sized enterprises (SMEs) with banks and other lenders.

Using figures from accounting software such as bexio, Excel files or annual reports, Archia analyzes financial data, generates standardized creditworthiness assessments, and lets SMEs compare indicative offers from matching lenders.

### Key Features

- **Guided onboarding:** Company lookup in the commercial register, then a four-step loan request.
- **Any data source:** bexio API, other accounting software, Excel, annual report or the company's accountant (simulated in the prototype except bexio).
- **Preliminary assessment:** Explainable assessment based on financial indicators, with a data-quality grade.
- **Lender Matching:** Customizable filters to connect lenders with suitable SMEs.
- **Loan Comparison:** Compare interest rates and financing conditions.
- **AI Financial Advisor:** Personalized financial insights and recommendations.
- **Data Security:** Controlled access to confidential financial information.

### Technology

Service-based architecture: Next.js (web app + BFF) · FastAPI services (Python) · PostgreSQL (one database per service) · RabbitMQ · Keycloak · bexio API

### Documentation

- [Brand, UX principles and demo journey](design/README.md): Archia colours, type and logo; Norman's design principles applied; sign-up and loan request screens; what is simulated
- [Architecture overview](architecture/README.md): review, use case and screens, domain and service model, architecture characteristics, style selection and trade-offs, runtime and integration, failure modes, security, deployment
- [Architecture Decision Records](adr/README.md): 33 ADRs
- [Master Product & Development Plan v1](CredSort_Master_Product_Development_Plan_EN_v1.md)
- [Architecture & Implementation Plan v1](CredSort_Architecture_Implementation_Plan_EN_v1.md)
- [Diagrams as Code](CredSort_Diagrams_as_Code_EN.md)

### Project Status

Under development as part of the **FinTech Certificate Programme at the University of St. Gallen (HSG)**.

The project is currently focused on building a functional MVP.
