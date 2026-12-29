package com.furkan.rota.config;

import jakarta.servlet.*;
import jakarta.servlet.http.*;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import java.io.IOException;
import java.net.URI;
import java.util.Set;

/** Local single-user application: reject cross-site browser writes and DNS rebinding. */
@Component
public class LocalRequestFilter extends OncePerRequestFilter {
    @Override protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain) throws ServletException, IOException {
        res.setHeader("X-Content-Type-Options","nosniff");
        // Reproducible JARs have fixed file timestamps; do not serve a stale index after rebuilding.
        res.setHeader("Cache-Control","no-store");
        if (!Set.of("localhost","127.0.0.1").contains(req.getServerName())) { res.sendError(403); return; }
        if (!Set.of("GET","HEAD","OPTIONS").contains(req.getMethod())) {
            if (!"web".equals(req.getHeader("X-Rota-Client"))) { res.sendError(403); return; }
            String origin=req.getHeader("Origin");
            if (origin!=null) {
                try {
                    URI uri=URI.create(origin);
                    if (!"http".equals(uri.getScheme()) || !Set.of("localhost","127.0.0.1").contains(uri.getHost()) || !Set.of(5178,8087).contains(uri.getPort())) { res.sendError(403); return; }
                } catch (IllegalArgumentException e) { res.sendError(403); return; }
            }
        }
        chain.doFilter(req,res);
    }
}
