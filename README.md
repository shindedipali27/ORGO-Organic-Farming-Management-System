# 🌱 ORGO – Organic Farming Management Software

**A Full Stack Java-Based Organic Farming Management System**

ORGO is a web-based Organic Farming Management Software designed to help farmers manage their farming activities digitally. It provides features for farm management, crop management, organic farming guidance, product shopping, and order management.

## 🚀 Project Overview

ORGO aims to connect farmers and customers through a digital platform while supporting organic farming practices.

## 🛠️ Technology Stack

### Frontend
- HTML5
- CSS3
- JavaScript
- Bootstrap

### Backend
- Java
- Spring Boot
- Spring Security
- REST APIs
- Spring Data JPA
- Hibernate

### Database
- MySQL
- MySQL Workbench

### Tools
- Eclipse IDE
- Apache Maven
- Git & GitHub

## ✨ Main Features

### 👨‍🌾 Farmer Module
- Farmer Registration and Login
- Farmer Dashboard
- Farm Management
- Crop Management
- Crop Recommendations
- Daily Farming Checklist
- Organic Farming Guides
- Organic Verification

### 🛒 Customer Module
- Customer Registration and Login
- Browse Products
- Product Categories
- Shopping Cart
- Wishlist
- Checkout
- Order Management
- Product Reviews

### 🔐 Admin Module
- Admin Login
- Admin Dashboard
- User Management
- Product Management
- Category Management
- Order Management

## 📁 Project Structure

```text
ORGO-Organic-Farming-Management-System/
│
├── ORGO/
│   ├── src/
│   │   └── main/
│   │       ├── java/
│   │       └── resources/
│   │           ├── static/
│   │           └── application.properties
│   ├── pom.xml
│   └── mvnw
│
├── database/
│   └── orgo.sql
│
├── .gitignore
└── README.md
```

## ⚙️ Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR-USERNAME/ORGO-Organic-Farming-Management-System.git
```

### 2. Open the Project

- Open Eclipse IDE.
- Import the ORGO folder as an Existing Maven Project.
- Wait for Maven dependencies to download.

### 3. Create MySQL Database

Open MySQL Workbench and create the database:

```sql
CREATE DATABASE orgo;
```

Import the provided database SQL file if available.

### 4. Configure Database

Configure your MySQL username and password using environment variables:

```properties
spring.datasource.url=jdbc:mysql://localhost:3306/orgo
spring.datasource.username=${DB_USERNAME:root}
spring.datasource.password=${DB_PASSWORD}
```

Set `DB_PASSWORD` before running the application.

### 5. Run the Application

- Run the Spring Boot application from Eclipse.
- Open your browser and access:

```text
http://localhost:8080
```

## 🎯 Project Objective

The main objective of ORGO is to provide a digital platform for organic farming management, helping farmers manage their farming activities and allowing customers to explore organic products.

## 👩‍💻 Developer

**Dipali Shinde**

## 📌 Project Information

- Project Name: ORGO
- Project Type: Full Stack Web Application
- Domain: Organic Farming Management
- Backend: Java Spring Boot
- Database: MySQL

---

⭐ If you find this project useful, feel free to explore the repository.
