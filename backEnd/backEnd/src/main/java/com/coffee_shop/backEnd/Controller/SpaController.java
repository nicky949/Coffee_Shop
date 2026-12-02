package com.coffee_shop.backEnd.Controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.RequestMapping;

/**
 * Forwards non-API, non-WebSocket, non-static-file routes to index.html
 * so the React Single Page Application (SPA) handles client-side navigation.
 */
@Controller
public class SpaController {

    @RequestMapping(value = {
            "/{path:^(?!api$|ws-cafe$|error$)[^\\.]*$}",
            "/{path1:^(?!api$|ws-cafe$|error$)[^\\.]*$}/{path2:[^\\.]*}"
    })
    public String forward() {
        return "forward:/index.html";
    }
}
