# Swavalambi Siddaganga Oil Mill API: Spring Boot 3.3 on Java 21.
# Render builds this with Root Directory "backend". Tests are skipped here because they need a MongoDB.

# ---- build ----
FROM maven:3.9.9-eclipse-temurin-21 AS build
WORKDIR /app
# Download dependencies first so code-only changes rebuild faster.
COPY pom.xml .
RUN mvn -q -B dependency:go-offline
COPY src ./src
RUN mvn -q -B -DskipTests package

# ---- run ----
FROM eclipse-temurin:21-jre
WORKDIR /app
RUN useradd --system --uid 10001 mill
COPY --from=build /app/target/siddaganga-oil-mill.jar app.jar
USER mill
# Render sets PORT; the app reads it (server.port=${PORT:8095}).
ENV PORT=8080
EXPOSE 8080
# Keep the JVM inside small (512 MB) instances.
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75 -XX:+UseSerialGC"
ENTRYPOINT ["java", "-jar", "app.jar"]
