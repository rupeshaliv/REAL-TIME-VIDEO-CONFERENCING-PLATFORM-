{

  let conn = null;
  let call = null;
  let mystream = null;
  let name = null;
  let peer = null;

  // Attendance tracking variables
  let attendanceRecords = [];
  let joinTime = null;
  let attendanceInterval = null;

  // Function to show notification
  function showNotification(message) {
    const notification = document.createElement('div');
    notification.className = 'attendance-notification';
    notification.style.cssText = `
      position: fixed;
      bottom: 20px;
      right: 20px;
      background: rgba(0, 0, 0, 0.8);
      color: white;
      padding: 15px;
      border-radius: 5px;
      z-index: 1000;
      animation: fadeIn 0.5s;
    `;
    notification.innerHTML = message;
    document.body.appendChild(notification);
    setTimeout(() => {
      notification.style.animation = 'fadeOut 0.5s';
      setTimeout(() => notification.remove(), 500);
    }, 3000);
  }

  // Add CSS for notifications
  const style = document.createElement('style');
  style.textContent = `
    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(20px); }
      to { opacity: 1; transform: translateY(0); }
    }
    @keyframes fadeOut {
      from { opacity: 1; transform: translateY(0); }
      to { opacity: 0; transform: translateY(20px); }
    }
  `;
  document.head.appendChild(style);

  // Function to record attendance
  function recordAttendance(participantName, duration) {
    const record = {
      name: participantName,
      duration: duration,
      timestamp: new Date().toISOString()
    };
    attendanceRecords.push(record);
    localStorage.setItem('attendanceRecords', JSON.stringify(attendanceRecords));
    showNotification(`Attendance recorded: ${participantName} - ${duration} minutes`);
  }

  // Function to display attendance records
  function updateAttendanceTable() {
    const tbody = document.getElementById('attendanceTableBody');
    tbody.innerHTML = '';
    
    const records = JSON.parse(localStorage.getItem('attendanceRecords')) || [];
    records.forEach(record => {
      const row = document.createElement('tr');
      const date = new Date(record.timestamp);
      const formattedDate = date.toLocaleString();
      
      row.innerHTML = `
        <td>${record.name}</td>
        <td>${record.duration}</td>
        <td>${formattedDate}</td>
      `;
      tbody.appendChild(row);
    });
  }

  // Function to export attendance to CSV
  function exportAttendanceToCSV() {
    const records = JSON.parse(localStorage.getItem('attendanceRecords')) || [];
    if (records.length === 0) {
      alert('No attendance records to export');
      return;
    }

    let csv = 'Name,Duration (minutes),Date & Time\n';
    records.forEach(record => {
      const date = new Date(record.timestamp);
      csv += `${record.name},${record.duration},"${date.toLocaleString()}"\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.setAttribute('hidden', '');
    a.setAttribute('href', url);
    a.setAttribute('download', 'attendance_records.csv');
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  // Add event listeners for attendance features
  const viewAttendanceButton = document.getElementById('viewAttendance');
  if (viewAttendanceButton) {
    viewAttendanceButton.addEventListener('click', updateAttendanceTable);
  }
  const exportAttendanceButton = document.getElementById('exportAttendance');
  if (exportAttendanceButton) {
    exportAttendanceButton.addEventListener('click', exportAttendanceToCSV);
  }

  // Load attendance records when the page loads
  window.addEventListener('load', () => {
    const savedRecords = localStorage.getItem('attendanceRecords');
    if (savedRecords) {
      attendanceRecords = JSON.parse(savedRecords);
    }
  });

  document.getElementById("disconnect").disabled = true;
  document.getElementById("clrmsg").disabled = true;
  document.getElementById("onlyvideo").disabled = true;
  document.getElementById("chat-msg").disabled = true;
  document.getElementById("chat-send").disabled = true;

 

  const VALID_ID_REGEX = /^[A-Za-z0-9_-]+$/;
  function buildValidPeerId(inputName) {
    const trimmed = (inputName || "").trim();
    // Replace whitespace with underscore, strip invalid characters
    const base = trimmed.replace(/\s+/g, "_").replace(/[^A-Za-z0-9_-]/g, "");
    if (!base || !VALID_ID_REGEX.test(base)) {
      return null;
    }
    // Add small random suffix to avoid collisions
    const suffix = Math.floor(Math.random() * 2 ** 8);
    return `${base}${suffix}`;
  }

  const land_name = document.getElementById("land-name");
  land_name.addEventListener("keyup", (event) => {
    const rawName = land_name.value;
    if (event.keyCode === 13) {
      const peerId = buildValidPeerId(rawName);
      if (!peerId) {
        alert("Name is invalid. Use letters, numbers, '_' or '-' only.");
        return;
      }
      // Store display name without random suffix
      name = rawName.trim().replace(/\s+/g, "_").replace(/[^A-Za-z0-9_-]/g, "");
      peer = new Peer(peerId);
      document.getElementById("chat-name").innerHTML = `${name} (id: ${peer.id})`;
      document.getElementById("land-name-div").style.display = "none";
      land_name.value = "";
      init();
    }
  });


  
  let remoteid = null;
  let currentPear = null;
  let isaudio = true;
  let isvideo = true;
  let toggleNav = false;


  const sharescreen = document.getElementById("sharescreen");
  const videoframe = document.getElementById("video-call-div");
  const cover = document.getElementById("cover");
  const connecttopeer = document.getElementById("connectpeer");
  const input_remote_id = document.getElementById("inputremoteid");
  const main_chat_input = document.getElementById("chat-msg");


  function init() {
    peer.on("open", (id) => { 
      console.log(`connected to peer server with ID: ${id}`);
    });
    peer.on("connection", (c) => { 
      document.getElementById("reconnect").style.display = "none";
      document.getElementById("disconnect").disabled = false;
      document.getElementById("clrmsg").disabled = false;
      document.getElementById("onlyvideo").disabled = false;
      document.getElementById("chat-msg").disabled = false;
      document.getElementById("chat-send").disabled = false;
      conn = c;
      cover.style.display = "none";
      document.getElementById(
        "chat-name"
      ).innerHTML = `connected with: ${conn.peer}`;
      remoteid = conn.peer;
      ready(); 
    });
    peer.on("call", (c) => { 
      document.getElementById("mute-audio").innerHTML =
        "<i class='fas fa-microphone'></i>"
      document.getElementById("mute-video").innerHTML =
        "<i class='fas fa-video'></i>"
      navigator.mediaDevices 
        .getUserMedia({
          video: true,
          audio: true,
        })
        .then((stream) => { 
          videoframe.style.display = "inline";
          mystream = stream;
          addLocalVideo(stream); 
          c.answer(stream); 
          c.on("stream", (remoteStream) => { 
            addRemoteVideo(remoteStream); 
            currentPear = c.peerConnection; 
            call = c;
          });
        })
        .catch((err) => { 
          console.log(err);
        });

      c.on("close", () => { 
        mystream.getVideoTracks()[0].disabled = true
        videoframe.style.display = "none";
        c.close();
      });
    });
    peer.on("close", function () { 
      console.log("connection closed");
    });

    peer.on("error", function (err) { 
      switch (err.type) {
        case "peer-unavailable": 
          alert("Entered ID Doesnt Exist or is invalid.\n Please re-enter");
          document.getElementById("connect-with-someone").click();
          document.getElementById("reconnect").style.display = "inline";
          document.getElementById("disconnect").disabled = true;
          document.getElementById("clrmsg").disabled = true;
          document.getElementById("onlyvideo").disabled = true;
          document.getElementById("chat-msg").disabled = true;
          document.getElementById("chat-send").disabled = true;
          break;
        case "unavailable-id": //error occurred when id entered is not found
          alert("ID not found or Unavailable.\n Please try again");
          location.reload();
          break;
        case "webrtc": //SDP transaction error or ICE candidate not found
          alert("please enter peer's ID")
          document.getElementById("connect-with-someone").click();
          document.getElementById("reconnect").style.display = "inline";
          document.getElementById("disconnect").disabled = true;
          document.getElementById("clrmsg").disabled = true;
          document.getElementById("onlyvideo").disabled = true;
          document.getElementById("chat-msg").disabled = true;
          document.getElementById("chat-send").disabled = true;
          break
        case "browser-incompatible": //when the client's browser does not support some or all WebRTC features
          alert("Browser incompatible.Please switch to Chrome")
          location.reload();
          break;
        case "network": //lost or cannot establish a connection to the signalling server
          alert("Network connection lost.")
          peer.reconnect();
          break;
        case "invalid-id": //when the id contains illegal characters
          alert("Invalid ID. Use letters, numbers, '_' or '-' only.");
          // Show input again for correction instead of reloading
          document.getElementById("land-name-div").style.display = "inline";
          document.getElementById("land-name").focus();
          break;
        case "invalid-key": //when API key passed into the Peer constructor contains illegal characters 
          alert("Invalid ID")
          location.reload();
          break;
        default:
          alert("Error occurred. Please try again");
          console.log(err.type);
          location.reload();
      }
    });
  }

  connecttopeer.addEventListener("click", () => {
    remoteid = input_remote_id.value;
    remoteid = remoteid.trim();
    if (remoteid != "") {
      document.getElementById("connect-with-someone").click();
      joinChat(remoteid); //connects to remote peer when button is clicked
      cover.style.display = "none";
    }
  });

  //handling calls below

  const videobtn = document.getElementById("onlyvideo");
  videobtn.addEventListener("click", () => {
    document.getElementById("mute-audio").innerHTML =
      "<i class='fas fa-microphone'></i>"
    document.getElementById("mute-video").innerHTML =
      "<i class='fas fa-video'></i>"
    videoframe.style.display = "inline";
    startvideocall(remoteid); //starts the media connection by taking local user media
  });


  function startvideocall(id) {
    navigator.mediaDevices
      .getUserMedia({
        video: true,
        audio: true,
      })
      .then((stream) => {
        mystream = stream;
        addLocalVideo(stream);
        call = peer.call(id, stream);
        call.on("stream", (remoteStream) => {
          addRemoteVideo(remoteStream);
          currentPear = call.peerConnection;
          callstart(call);
          startAttendanceTracking(); // Start tracking attendance when call starts
        });
      })
      .catch((err) => {
        console.log(err);
      });
  }

  function callstart(call) {
    console.log(call.peer);
    call.on("close", () => {
      mystream.getVideoTracks()[0].disabled = true;
      videoframe.style.display = "none";
      call.close();
      stopAttendanceTracking(); // Stop tracking when call ends
    });
  }

  function addRemoteVideo(stream) {
    document.getElementById("remote-video").srcObject = stream; //adds incoming remote stream to local video element
  }

  function addLocalVideo(stream) {
    document.getElementById("local-video").srcObject = stream; //adds outgoing local stream to remote video element
  }

  function muteaudio() {
    isaudio = !isaudio;
    mystream.getAudioTracks()[0].enabled = isaudio;
    if (isaudio == false) {
      document.getElementById("mute-audio").innerHTML =
        "<i class='fas fa-microphone-slash'></i>";
    } else {
      document.getElementById("mute-audio").innerHTML =
        "<i class='fas fa-microphone'></i>";
    }
  }

  function mutevideo() {
    isvideo = !isvideo;
    mystream.getVideoTracks()[0].enabled = isvideo;
    if (isvideo == false) {
      document.getElementById("mute-video").innerHTML =
        "<i class='fas fa-video-slash'></i>";
    } else {
      document.getElementById("mute-video").innerHTML =
        "<i class='fas fa-video'></i>";
    }
  }

  //code for screenshare below

  sharescreen.addEventListener("click", (e) => { //gets display media
    navigator.mediaDevices
      .getDisplayMedia({
        video: {
          cursor: "always",
        },
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
        },
      })
      .then((stream) => {
        let videoTrack = stream.getVideoTracks()[0];
        videoTrack.onended = () => {
          stopScreenShare();
        };
        let sender = currentPear.getSenders().find((s) => { //gets the senders media data
          return s.track.kind == videoTrack.kind;
        });
        sender.replaceTrack(videoTrack); //replaces the video track with display media
      })
      .catch((err) => {
        alert("did not get permissions for screen share");
      });
  });

  function stopScreenShare() { //stops screenshare
    let videoTrack = mystream.getVideoTracks()[0];
    let sender = currentPear.getSenders().find((s) => {
      return s.track.kind == videoTrack.kind;
    });
    sender.replaceTrack(videoTrack);
  }

  function endcall() {
    if (call) {
      call.close();
      stopAttendanceTracking(); // Stop tracking when call is ended manually
    }
    videoframe.style.display = "none";
  }

  function openCloseNav() {
    toggleNav = !toggleNav;
    if (toggleNav == false) {
      document.getElementById("mySidenav").style.width = "0";
    } else {
      document.getElementById("chat").className = "fas fa-comment-alt";
      document.getElementById("mySidenav").style.width = "300px";
    }
  }

  function closeNav() {
    toggleNav = false;
    document.getElementById("mySidenav").style.width = "0";
  }

  const disconnectchatbtn = document.getElementById("disconnect");
  const clearchat = document.getElementById("clrmsg");
  const msginput = document.getElementById("chat-msg");
  const msginput_incall = document.getElementById("chat_input_incall");
  const sendbtn = document.getElementById("chat-send");
  const chatbdy = document.getElementById("chat-target");
  const chatbody = document.getElementById("chat-body");

  clearchat.addEventListener("click", () => { //clears chat for local
    chatbdy.innerHTML = "";
    chatbody.innerHTML = "";
  });

  disconnectchatbtn.addEventListener("click", () => { //disconnects clients will the signalling server
    alert("disconnected with peer");
    conn.close();
    location.reload();
  });

  msginput.addEventListener("keyup", (event) => { //takes input message from main chat window
    if (event.keyCode === 13) {
      event.preventDefault();
      sendbtn.click();
      msginput.value = "";
      console.log(remoteid);
    }
  });

  sendbtn.onclick = () => {
    if (msginput.value != "") {
      let m = msginput.value;
      m = m.trim();
      if (m != "") {
        msginput.value = "";
        addmsglocal(m);
        addmsglocalmain(m);
        conn.send(m); //sends data through the data connection channel
        chatbdy.scrollTo(0, chatbdy.scrollHeight); //adjusts the chat so that incoming messages are visible
        chatbody.scrollTo(0, chatbody.scrollHeight);
      }
    }
  };

  msginput_incall.addEventListener("keypress", (event) => {
    if (event.keyCode === 13) {
      document.getElementById("send").click();
      msginput_incall.value = ""; //takes input from the main chat window
    }
  });
  document.getElementById("send").onclick = () => {
    if (msginput_incall.value != "") {
      let m = msginput_incall.value;
      m = m.trim();
      if (m != "") {
        msginput_incall.value = "";
        addmsglocal(m);
        addmsglocalmain(m);
        conn.send(m); //sends data through the data connection channel
        chatbdy.scrollTo(0, chatbdy.scrollHeight);
        chatbody.scrollTo(0, chatbody.scrollHeight);
      }
    }
  };

  //code for displaying messages in local body inside the vid call chat
  function addmsglocal(msg) {
    let now = new Date();
    let h = now.getHours();
    let m = addZero(now.getMinutes());
    let s = addZero(now.getSeconds());

    function addZero(t) {
      if (t < 10) t = "0" + t;
      return t;
    }

    let msgbody =
      '<br><div class="msg"><div class="msg-head">' +
      '<span class="name">' +
      "YOU" +
      "</span>" +
      '<span class="time">' +
      h +
      ":" +
      m +
      "</span></div>" +
      '<div class="msg-body">' +
      msg +
      "</div></div>";

    chatbody.innerHTML = chatbody.innerHTML + msgbody;
  }


  //code for displaying messages in local body in the main chat window
  function addmsglocalmain(msg) {
    let now = new Date();
    let h = now.getHours();
    let m = addZero(now.getMinutes());
    let s = addZero(now.getSeconds());

    function addZero(t) {
      if (t < 10) t = "0" + t;
      return t;
    }

    let msgbody =
      '<br><div class="msg-main"><div class="msg-head-main">' +
      '<span class="name-main">' +
      "YOU" +
      "</span>" +
      '<span class="time-main">' +
      h +
      ":" +
      m +
      "</span></div>" +
      '<div class="msg-body-main">' +
      msg +
      "</div></div><br>";

    chatbdy.innerHTML = chatbdy.innerHTML + msgbody;
  }

  //code for displaying messages in remote body inside the vid call chat
  function addmsgremote(msg) {
    let now = new Date();
    let h = now.getHours();
    let m = addZero(now.getMinutes());
    let s = addZero(now.getSeconds());

    function addZero(t) {
      if (t < 10) t = "0" + t;
      return t;
    }

    let msgbody =
      '<br><div class="msg-remote"><div class="msg-head">' +
      '<span class="name">' +
      `${remoteid}` +
      "</span>" +
      '<span class="time">' +
      h +
      ":" +
      m +
      "</span></div>" +
      '<div class="msg-body-remote">' +
      msg +
      "</div></div>";

    chatbody.innerHTML = chatbody.innerHTML + msgbody;
  }

  //code for displaying messages in remote body in the main chat window
  function addmsgremotemain(msg) {
    let now = new Date();
    let h = now.getHours();
    let m = addZero(now.getMinutes());
    let s = addZero(now.getSeconds());

    function addZero(t) {
      if (t < 10) t = "0" + t;
      return t;
    }

    let msgbody =
      '<br><div class="msg-remote-main"><div class="msg-head-main">' +
      '<span class="name-main">' +
      `${remoteid}` +
      "</span>" +
      '<span class="time-main">' +
      h +
      ":" +
      m +
      "</span></div>" +
      '<div class="msg-body-remote-main">' +
      msg +
      "</div></div>";

    chatbdy.innerHTML = chatbdy.innerHTML + msgbody;
  }

  //initializes listening on the the data connection 
  function joinChat(id) {
    conn = peer.connect(id, { //declaring a data connection with the remote peer through it's id
      reliable: true,
    });

    conn.on("open", () => { //listens to open event which starts once peer is successfully connected to the remote peer.
      document.getElementById(
        "chat-name"
      ).innerHTML = `connected with: ${conn.peer}`;
      document.getElementById("reconnect").style.display = "none";
      document.getElementById("disconnect").disabled = false;
      document.getElementById("clrmsg").disabled = false;
      document.getElementById("onlyvideo").disabled = false;
      document.getElementById("chat-msg").disabled = false;
      document.getElementById("chat-send").disabled = false;
    });

    conn.on("data", (data) => { //listens to data event from remote peer 
      if (toggleNav == false) {
        document.getElementById("chat").className = "fas fa-comment-alt jiggle";
      }
      addmsgremote(data);
      addmsgremotemain(data);
      chatbdy.scrollTo(0, chatbdy.scrollHeight);
      chatbody.scrollTo(0, chatbody.scrollHeight);
    });
    conn.on("close", () => {
      alert("connection closed");
      location.reload();
    });
  }

  function ready() {
    conn.on("data", (data) => { //listens to data events from local peer
      if (toggleNav == false) {
        document.getElementById("chat").className = "fas fa-comment-alt jiggle";
      }
      addmsgremote(data);
      addmsgremotemain(data);
      chatbdy.scrollTo(0, chatbdy.scrollHeight);
      chatbody.scrollTo(0, chatbody.scrollHeight);
    });
    conn.on("close", () => { //Listens to close connection event from remote peer
      alert("connection closed");
      location.reload();
    });
  }

  // Function to start attendance tracking
  function startAttendanceTracking() {
    joinTime = new Date();
    attendanceInterval = setInterval(() => {
      const currentTime = new Date();
      const duration = (currentTime - joinTime) / (1000 * 60); // duration in minutes
      
      if (duration >= 30) {
        recordAttendance(name, Math.floor(duration));
        clearInterval(attendanceInterval);
      }
    }, 60000); // Check every minute
  }

  // Function to stop attendance tracking
  function stopAttendanceTracking() {
    if (attendanceInterval) {
      clearInterval(attendanceInterval);
    }
  }
}