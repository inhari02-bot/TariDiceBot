FROM nginx:alpine
COPY *.html *.js *.css /usr/share/nginx/html/
COPY assets/ /usr/share/nginx/html/assets/
EXPOSE 80
