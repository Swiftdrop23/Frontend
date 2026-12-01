import CourierApp from "../features/courier/CourierApp";
import CourierRouteMap from "../pages/courier/CourierRouteMap";
import CourierCash from "../pages/courier/CourierCash";
import CourierNotifications from "../pages/courier/CourierNotifications";
import { accountRoutes } from "./accountRoutes";
import type { PageRoute } from "./pageRoute";


export const courierRoutes: PageRoute[] = [
  { path: "deliveries", element: <CourierApp embedded /> },
  { path: "route-map", element: <CourierRouteMap /> },
  { path: "cash", element: <CourierCash /> },
  { path: "notifications", element: <CourierNotifications /> },
  ...accountRoutes("COURIER"),
];
