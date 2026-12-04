import AllParcelsPage from "../pages/dispatcher/AllParcelsPage";
import AssignParcelPage from "../pages/dispatcher/AssignParcelPage";
import CourierDetailPage from "../pages/dispatcher/CourierDetailPage";
import CourierWorkloadsPage from "../pages/dispatcher/CourierWorkloadsPage";
import DispatcherNotifications from "../pages/dispatcher/DispatcherNotifications";
import UnassignedParcelsPage from "../pages/dispatcher/UnassignedParcelsPage";
import { accountRoutes } from "./accountRoutes";
import type { PageRoute } from "./pageRoute";
import DispatcherCashPage from "../pages/dispatcher/DispatcherCashPage";

export const dispatcherRoutes: PageRoute[] = [
  { path: "unassigned-parcels", element: <UnassignedParcelsPage /> },
  {
    path: "unassigned-parcels/:parcelId/assign",
    element: <AssignParcelPage />,
  },
  { path: "courier-workloads", element: <CourierWorkloadsPage /> },
  { path: "courier-workloads/:courierId", element: <CourierDetailPage /> },
  { path: "all-parcels", element: <AllParcelsPage /> },
  { path: "courier-cash", element: <DispatcherCashPage /> },
  { path: "notifications", element: <DispatcherNotifications /> },
  ...accountRoutes("DISPATCHER"),
];
