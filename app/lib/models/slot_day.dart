class SlotDay {
  SlotDay({
    required this.date,
    required this.day,
    required this.slots,
    this.isAvailable = false,
  });

  final String date;
  final String day;
  final bool isAvailable;
  final List<TimeSlot> slots;

  factory SlotDay.fromJson(Map<String, dynamic> json) {
    final slotsRaw = json['slots'];
    return SlotDay(
      date: json['date']?.toString() ?? '',
      day: json['day']?.toString() ?? '',
      isAvailable: json['isAvailable'] == true,
      slots: slotsRaw is List
          ? slotsRaw.map((e) => TimeSlot.fromJson(Map<String, dynamic>.from(e as Map))).toList()
          : [],
    );
  }
}

class TimeSlot {
  TimeSlot({
    required this.time,
    required this.displayTime,
    required this.isBooked,
    this.clinicId,
    this.clinicName,
    this.consultationFee,
  });

  final String time;
  final String displayTime;
  final bool isBooked;
  final String? clinicId;
  final String? clinicName;
  final num? consultationFee;

  factory TimeSlot.fromJson(Map<String, dynamic> json) {
    return TimeSlot(
      time: json['time']?.toString() ?? '',
      displayTime: json['displayTime']?.toString() ?? json['time']?.toString() ?? '',
      isBooked: json['isBooked'] == true,
      clinicId: json['clinicId']?.toString(),
      clinicName: json['clinicName']?.toString(),
      consultationFee: json['consultationFee'] as num?,
    );
  }
}
