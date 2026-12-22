# Pletl Pack backend as a container for Vercel.
# Vercel tells the app which port to use through the PORT environment variable.

# 1. Build the jar with the Maven wrapper.
FROM eclipse-temurin:21-jdk AS build
WORKDIR /src
COPY .mvn .mvn
COPY mvnw pom.xml ./
RUN sed -i 's/\r$//' mvnw && sh ./mvnw -q -B dependency:go-offline
COPY src src
RUN sh ./mvnw -q -B -DskipTests package \
 && cp target/pletl-pack.jar /src/app.jar \
 && java -Djarmode=tools -jar /src/app.jar extract --destination /src/extracted && ls /src/extracted

# 2. Small runtime image with only the Java runtime and the app.
FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /src/extracted/ ./
RUN useradd --system --uid 10001 pletl
USER pletl
ENV PORT=8080
EXPOSE 8080
# TieredStopAtLevel=1 makes the JVM start faster, which matters because the app scales to zero.
CMD ["sh", "-c", "exec java -XX:MaxRAMPercentage=75 -XX:TieredStopAtLevel=1 -Djava.security.egd=file:/dev/./urandom -jar app.jar"]
