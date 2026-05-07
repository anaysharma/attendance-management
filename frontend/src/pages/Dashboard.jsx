import { useState, useRef, useEffect } from "react";
import { io } from "socket.io-client";
import { useSelector } from "react-redux";
import Webcam from "react-webcam";
import moment from "moment";
import { format } from "date-fns";
import { Camera, Clock, MapPin, Loader2, Calendar as CalendarIcon } from "lucide-react";
import {
  useGetMyAttendanceQuery,
  usePunchInMutation,
  usePunchOutMutation,
  useRequestOvertimeMutation,
} from "../store/api/apiSlice";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
const Dashboard = () => {
  const { user } = useSelector((state) => state.auth);
  const [dateFilter, setDateFilter] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const limit = 10;

  const { data, isLoading, refetch } = useGetMyAttendanceQuery({
    date: dateFilter,
    page: currentPage,
    limit,
  });

  const attendanceHistory = data?.data;
  const totalPages = data?.pages || 1;

  const [punchIn, { isLoading: isPunchInLoading }] = usePunchInMutation();
  const [punchOut, { isLoading: isPunchOutLoading }] = usePunchOutMutation();
  const [requestOvertime, { isLoading: isOTLoading }] =
    useRequestOvertimeMutation();

  const webcamRef = useRef(null);
  const [location, setLocation] = useState(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [actionType, setActionType] = useState(null);
  const [otDialogOpen, setOtDialogOpen] = useState(false);
  const [otHours, setOtHours] = useState("");
  const [targetOtDate, setTargetOtDate] = useState("");

  const todayStr = moment().format("YYYY-MM-DD");
  const todayRecord = attendanceHistory?.find((r) => r.date === todayStr);
  const activeSession = attendanceHistory?.find((r) => !r.punchOutTime);
  
  const canPunchIn = !activeSession && !todayRecord;
  const canPunchOut = !!activeSession;
  const shiftCompleted = todayRecord && todayRecord.punchOutTime != null;
  const displayRecord = activeSession || todayRecord;

  useEffect(() => {
    if (user) {
      const socket = io(import.meta.env.PROD ? '/' : import.meta.env.VITE_SOCKET_URL);
      socket.emit("join", user.id);

      socket.on("notification", (notif) => {
        toast.info(notif.message);
        refetch();
      });

      return () => {
        socket.disconnect();
      };
    }
  }, [user, refetch]);

  useEffect(() => {
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      (err) => console.error("Location error", err),
    );
  }, []);

  const handleAction = async () => {
    if (!location) {
      toast.error("Location is required. Please enable location permissions.");
      return;
    }
    const imageSrc = webcamRef.current.getScreenshot();
    if (!imageSrc) {
      toast.error("Failed to capture image. Please ensure camera is allowed.");
      return;
    }

    try {
      if (actionType === "in") {
        await punchIn({
          lat: location.lat,
          lng: location.lng,
          selfieImage: imageSrc,
        }).unwrap();
      } else {
        await punchOut({
          lat: location.lat,
          lng: location.lng,
          punchOutSelfieImage: imageSrc,
        }).unwrap();
      }
      setIsCameraActive(false);
      refetch();
    } catch (err) {
      toast.error(err.data?.message || "Error processing request");
    }
  };

  const handleRequestOT = async () => {
    if (!otHours || isNaN(otHours)) return toast.warning("Enter valid hours");
    try {
      await requestOvertime({ date: targetOtDate, hours: Number(otHours) }).unwrap();
      setOtDialogOpen(false);
      setOtHours("");
      refetch();
      toast.success("Overtime requested");
    } catch (err) {
      toast.error(err.data?.message || "Error requesting overtime");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <div className="flex items-center gap-4">
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant={"outline"}
                className={`w-[240px] justify-start text-left font-normal ${!dateFilter && "text-muted-foreground"}`}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {dateFilter ? format(new Date(dateFilter), "PPP") : <span>Filter by date</span>}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="end">
              <Calendar
                mode="single"
                selected={dateFilter ? new Date(dateFilter) : undefined}
                onSelect={(date) => {
                  setDateFilter(date ? format(date, "yyyy-MM-dd") : "");
                  setCurrentPage(1);
                }}
                initialFocus
              />
            </PopoverContent>
          </Popover>
          <h3 className="text-muted-foreground">
            {moment().format("MMMM Do YYYY")}
          </h3>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Attendance Action</CardTitle>
            <CardDescription>
              Verify presence with live selfie and location.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isCameraActive ? (
              <div className="space-y-4">
                <div className="rounded-lg overflow-hidden border">
                  <Webcam
                    audio={false}
                    ref={webcamRef}
                    screenshotFormat="image/jpeg"
                    width="100%"
                    videoConstraints={{ facingMode: "user" }}
                  />
                </div>
                <div className="flex gap-4">
                  <Button
                    className="flex-1"
                    variant={actionType === "in" ? "default" : "destructive"}
                    onClick={handleAction}
                    disabled={isPunchInLoading || isPunchOutLoading}
                  >
                    {(isPunchInLoading || isPunchOutLoading) ? (
                      <Loader2 className="mr-2 animate-spin" />
                    ) : (
                      <Camera className="mr-2" />
                    )}
                    Confirm Punch {actionType === "in" ? "In" : "Out"}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setIsCameraActive(false)}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex gap-4">
                {canPunchIn && (
                  <Button
                    onClick={() => {
                      setActionType("in");
                      setIsCameraActive(true);
                    }}
                  >
                    <Clock className="mr-2" /> Punch In
                  </Button>
                )}
                {canPunchOut && (
                  <Button
                    variant="destructive"
                    onClick={() => {
                      setActionType("out");
                      setIsCameraActive(true);
                    }}
                  >
                    <Clock className="mr-2" /> Punch Out
                  </Button>
                )}
                {shiftCompleted && !activeSession && (
                  <Badge variant="outline">Shift Completed</Badge>
                )}
              </div>
            )}

            {location && (
              <p className="mt-4 text-sm text-muted-foreground flex items-center">
                <MapPin className="mr-1 size-4" /> {location.lat.toFixed(4)},{" "}
                {location.lng.toFixed(4)}
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{activeSession && activeSession.date !== todayStr ? `Active Session (${activeSession.date})` : "Today's Stats"}</CardTitle>
          </CardHeader>
          <CardContent>
            {displayRecord ? (
              <div className="space-y-4">
                <div>
                  <small className="text-muted-foreground">Punch In</small>
                  <h3 className="text-xl font-semibold">
                    {moment(displayRecord.punchInTime).format("h:mm A")}
                  </h3>
                </div>
                {displayRecord.punchOutTime && (
                  <div>
                    <small className="text-muted-foreground">Punch Out</small>
                    <h3 className="text-xl font-semibold">
                      {moment(displayRecord.punchOutTime).format("h:mm A")}
                    </h3>
                  </div>
                )}
                {displayRecord.punchOutTime && (
                  <>
                    <div>
                      <small className="text-muted-foreground">Working Hours</small>
                      <h3 className="text-xl font-semibold">
                        {displayRecord.workingHours} hrs
                      </h3>
                    </div>
                    <div>
                      <small className="text-muted-foreground block mb-1">
                        Status
                      </small>
                      <Badge
                        variant={
                          displayRecord.workingHours >= 8 ? "default" : "secondary"
                        }
                        className={
                          displayRecord.workingHours >= 8 ? "bg-emerald-600" : ""
                        }
                      >
                        {displayRecord.workingHours >= 8
                          ? "Completed (≥ 8h)"
                          : "Incomplete (< 8h)"}
                      </Badge>
                    </div>
                  </>
                )}
                {!displayRecord.punchOutTime && (
                   <div>
                     <small className="text-muted-foreground">Status</small>
                     <h3 className="text-lg font-medium text-emerald-600 animate-pulse">Currently Active</h3>
                   </div>
                )}
              </div>
            ) : (
              <p className="text-muted-foreground">
                No punch record for today yet.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Attendance History</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p>Loading...</p>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>In</TableHead>
                    <TableHead>Out</TableHead>
                    <TableHead>Hours</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Overtime</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {attendanceHistory?.map((record) => (
                    <TableRow key={record._id}>
                      <TableCell>{record.date}</TableCell>
                      <TableCell>
                        {moment(record.punchInTime).format("h:mm A")}
                      </TableCell>
                      <TableCell>
                        {record.punchOutTime
                          ? moment(record.punchOutTime).format("h:mm A")
                          : "-"}
                      </TableCell>
                      <TableCell>{record.workingHours}</TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            record.workingHours >= 8 ? "default" : "secondary"
                          }
                          className={
                            record.workingHours >= 8 ? "bg-emerald-600" : ""
                          }
                        >
                          {record.workingHours >= 8
                            ? "Completed"
                            : "Incomplete"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {record.overtimeRequested ? (
                          <Badge variant="outline">
                            {record.overtimeStatus} ({record.overtimeHours}h)
                          </Badge>
                        ) : (
                          <Button
                            variant="outline"
                            onClick={() => handleRequestOT(record.date)}
                            disabled={isOTLoading || !record.punchOutTime}
                          >
                            Request OT
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                  {!attendanceHistory?.length && (
                    <TableRow>
                      <TableCell
                        colSpan="6"
                        className="text-center text-muted-foreground"
                      >
                        No records found
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>

              <Dialog open={otDialogOpen} onOpenChange={setOtDialogOpen}>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Request Overtime - {targetOtDate}</DialogTitle>
                  </DialogHeader>
                  <div className="py-4 space-y-2">
                    <Label htmlFor="ot-hours">Hours Requested</Label>
                    <Input
                      id="ot-hours"
                      type="number"
                      placeholder="e.g. 2"
                      value={otHours}
                      onChange={(e) => setOtHours(e.target.value)}
                    />
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setOtDialogOpen(false)}>Cancel</Button>
                    <Button onClick={handleRequestOT} disabled={isOTLoading}>
                      {isOTLoading && <Loader2 className="mr-2 size-4 animate-spin" />}
                      Submit Request
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
              {totalPages > 1 && (
                <div className="flex justify-center gap-2 mt-4">
                  <Button
                    variant="outline"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                  >
                    Previous
                  </Button>
                  <div className="flex items-center text-sm font-medium">
                    Page {currentPage} of {totalPages}
                  </div>
                  <Button
                    variant="outline"
                    onClick={() =>
                      setCurrentPage((p) => Math.min(totalPages, p + 1))
                    }
                    disabled={currentPage === totalPages}
                  >
                    Next
                  </Button>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Dashboard;
