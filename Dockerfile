# ==========================================
# Stage 1: Build Frontend (React + Vite)
# ==========================================
FROM node:22-alpine AS fe-build
WORKDIR /fe

# Copy package files first to leverage Docker layer cache
COPY chill-cafe-fe/package*.json ./
RUN npm ci

# Copy frontend source and build production static files into /fe/dist
COPY chill-cafe-fe/ ./
RUN npm run build

# ==========================================
# Stage 2: Build Backend (Java 21 + Maven)
# ==========================================
FROM maven:3.9-eclipse-temurin-21-alpine AS be-build
WORKDIR /be

# Copy pom.xml first and download dependencies
COPY backEnd/backEnd/pom.xml ./
RUN mvn dependency:go-offline -B

# Copy backend source code
COPY backEnd/backEnd/src ./src

# Copy built Frontend files into Spring Boot's static resources folder
COPY --from=fe-build /fe/dist ./src/main/resources/static

# Package Spring Boot fat JAR
RUN mvn package -DskipTests -B

# ==========================================
# Stage 3: Run Application (Lightweight JRE)
# ==========================================
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

COPY --from=be-build /be/target/*.jar app.jar

EXPOSE 8080

# Limit heap memory to fit comfortably inside free-tier 512MB RAM servers
ENTRYPOINT ["java", "-Xmx384m", "-jar", "app.jar"]
