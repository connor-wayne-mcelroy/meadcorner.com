FROM eclipse-temurin:21-jre-jammy@sha256:c49679030e6d840bd2ec87f6f0fe4bef44f788db4b80128c2b09f71563aa1a7f AS jre
FROM node:22-bookworm-slim@sha256:c88745c2d38bc82ba20d2bdfdb18423b1d2b8968dbcfc6dbae140044ed14b31e
COPY --from=jre /opt/java/openjdk /opt/java/openjdk
ENV PATH="/opt/java/openjdk/bin:$PATH" CI=true FIREBASE_CLI_DISABLE_USAGE=true
RUN npm install --global firebase-tools@15.21.0 --no-audit --no-fund
USER node
WORKDIR /home/node
RUN firebase setup:emulators:storage
COPY storage.rules sandbox/firebase.json ./
CMD ["firebase","emulators:start","--project","demo-meadcorner","--only","auth,storage"]
