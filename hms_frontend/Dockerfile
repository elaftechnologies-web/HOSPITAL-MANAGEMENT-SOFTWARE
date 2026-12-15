FROM node:20-alpine AS build
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci
COPY . .
ARG VITE_APP_NAME=HMS
ARG VITE_DEMO_MODE=true
ARG VITE_DEMO_PASSWORD=
ENV VITE_APP_NAME=${VITE_APP_NAME} \
	VITE_DEMO_MODE=${VITE_DEMO_MODE} \
	VITE_DEMO_PASSWORD=${VITE_DEMO_PASSWORD}
RUN npm run build

FROM nginx:alpine AS production
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
