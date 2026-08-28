import 'package:dartz/dartz.dart';

import '../errors/failures.dart';

/// Base contract for application use cases.
abstract class UseCase<Result, Params> {
  /// Executes the use case with the given [params].
  Future<Either<Failure, Result>> call(Params params);
}

/// Marker class for use cases that do not require parameters.
class NoParams {
  /// Creates a [NoParams] instance.
  const NoParams();
}
